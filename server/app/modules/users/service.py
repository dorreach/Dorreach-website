import re
from typing import Any

from pymongo.asynchronous.database import AsyncDatabase
from pymongo.errors import DuplicateKeyError

from app.core.exceptions import BadRequestError, ConflictError, NotFoundError, UnauthorizedError
from app.core.security import hash_password, utc_now, verify_password
from app.modules.users.models import UserRole, serialize_address, serialize_user
from app.modules.users.repository import AddressesRepository, UsersRepository
from app.modules.users.schemas import (
    AddressCreateRequest,
    AddressUpdateRequest,
    ChangePasswordRequest,
    UpdateProfileRequest,
)
from app.shared.object_id import parse_object_id
from app.shared.pagination import build_pagination_meta


class UsersService:
    """Business rules for user records, profile, password, addresses, and admin customers."""

    def __init__(self, db: AsyncDatabase) -> None:
        self.repo = UsersRepository(db)
        self.addresses_repo = AddressesRepository(db)

    async def get_by_id_raw(self, user_id: str, *, include_password: bool = False) -> dict[str, Any] | None:
        oid = parse_object_id(user_id, "user_id")
        return await self.repo.find_by_id(oid, include_password=include_password)

    async def get_public_user(self, user_id: str) -> dict[str, Any]:
        doc = await self.get_by_id_raw(user_id, include_password=False)
        if not doc:
            raise NotFoundError("User not found.", code="USER_NOT_FOUND")
        return serialize_user(doc)

    async def find_by_email_raw(self, email: str, *, include_password: bool = False) -> dict[str, Any] | None:
        return await self.repo.find_by_email(email, include_password=include_password)

    async def find_by_phone_raw(self, phone: str, *, include_password: bool = False) -> dict[str, Any] | None:
        return await self.repo.find_by_phone(phone, include_password=include_password)

    async def create_user(
        self,
        *,
        name: str,
        email: str | None,
        phone: str | None,
        password_hash: str,
        role: UserRole = UserRole.CUSTOMER,
    ) -> dict[str, Any]:
        if email:
            existing_email = await self.repo.find_by_email(email)
            if existing_email:
                raise ConflictError("An account with this email already exists.", code="EMAIL_EXISTS")
        if phone:
            existing_phone = await self.repo.find_by_phone(phone)
            if existing_phone:
                raise ConflictError("An account with this phone number already exists.", code="PHONE_EXISTS")

        now = utc_now()
        doc: dict[str, Any] = {
            "name": name.strip(),
            "role": role.value,
            "password_hash": password_hash,
            "is_blocked": False,
            "created_at": now,
            "updated_at": now,
        }
        if email is not None:
            doc["email"] = email
        if phone is not None:
            doc["phone"] = phone

        try:
            inserted = await self.repo.insert_user(doc)
        except DuplicateKeyError as exc:
            raise ConflictError("An account with this email or phone already exists.", code="ACCOUNT_EXISTS") from exc

        return serialize_user(inserted)

    async def update_profile(self, user_id: str, payload: UpdateProfileRequest) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        current = await self.repo.find_by_id(uid, include_password=False)
        if not current:
            raise NotFoundError("User not found.", code="USER_NOT_FOUND")

        data = payload.model_dump(exclude_unset=True)
        set_fields: dict[str, Any] = {}
        unset_fields: dict[str, Any] = {}

        next_email = current.get("email")
        next_phone = current.get("phone")

        if "name" in data and data["name"] is not None:
            set_fields["name"] = data["name"].strip()

        if "preferred_language" in data and data["preferred_language"] is not None:
            set_fields["preferred_language"] = data["preferred_language"]

        if "email" in data:
            new_email = data["email"]
            if new_email:
                conflict = await self.repo.find_by_email(new_email)
                if conflict and conflict["_id"] != uid:
                    raise ConflictError("An account with this email already exists.", code="EMAIL_EXISTS")
                set_fields["email"] = new_email
                next_email = new_email
            else:
                unset_fields["email"] = ""
                next_email = None

        if "phone" in data:
            new_phone = data["phone"]
            if new_phone:
                conflict = await self.repo.find_by_phone(new_phone)
                if conflict and conflict["_id"] != uid:
                    raise ConflictError("An account with this phone number already exists.", code="PHONE_EXISTS")
                set_fields["phone"] = new_phone
                next_phone = new_phone
            else:
                unset_fields["phone"] = ""
                next_phone = None

        if not next_email and not next_phone:
            raise BadRequestError(
                "Account must keep at least an email address or a mobile number.",
                code="CONTACT_REQUIRED",
            )

        if not set_fields and not unset_fields:
            return serialize_user(current)

        set_fields["updated_at"] = utc_now()
        try:
            updated = await self.repo.update_user(
                uid, set_fields=set_fields, unset_fields=unset_fields or None
            )
        except DuplicateKeyError as exc:
            raise ConflictError("Email or phone is already in use.", code="ACCOUNT_EXISTS") from exc
        if not updated:
            raise NotFoundError("User not found.", code="USER_NOT_FOUND")
        return serialize_user(updated)

    async def change_password(self, user_id: str, payload: ChangePasswordRequest) -> None:
        uid = parse_object_id(user_id, "user_id")
        current = await self.repo.find_by_id(uid, include_password=True)
        if not current:
            raise NotFoundError("User not found.", code="USER_NOT_FOUND")

        if not await verify_password(payload.current_password, current["password_hash"]):
            raise UnauthorizedError("Current password is incorrect.", code="INVALID_CURRENT_PASSWORD")

        if payload.current_password == payload.new_password:
            raise BadRequestError(
                "New password must be different from your current password.",
                code="PASSWORD_UNCHANGED",
            )

        new_hash = await hash_password(payload.new_password)
        await self.repo.update_user(
            uid,
            set_fields={"password_hash": new_hash, "updated_at": utc_now()},
        )

    # --- Admin customers ---
    async def list_customers_admin(
        self,
        *,
        search: str | None = None,
        is_blocked: bool | None = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple[list[dict[str, Any]], dict[str, int]]:
        query: dict[str, Any] = {"role": UserRole.CUSTOMER.value}
        if is_blocked is not None:
            query["is_blocked"] = is_blocked
        if search and search.strip():
            pattern = re.escape(search.strip())
            query["$or"] = [
                {"name": {"$regex": pattern, "$options": "i"}},
                {"email": {"$regex": pattern, "$options": "i"}},
                {"phone": {"$regex": pattern, "$options": "i"}},
            ]

        skip = (page - 1) * limit
        docs, total = await self.repo.find_customers_paginated(query, skip=skip, limit=limit)
        return [serialize_user(d) for d in docs], build_pagination_meta(page=page, limit=limit, total=total)

    async def get_customer_admin(self, customer_id: str) -> dict[str, Any]:
        uid = parse_object_id(customer_id, "customer_id")
        doc = await self.repo.find_by_id(uid, include_password=False)
        if not doc or doc.get("role") != UserRole.CUSTOMER.value:
            raise NotFoundError("Customer not found.", code="CUSTOMER_NOT_FOUND")
        return serialize_user(doc)

    async def set_customer_blocked(self, customer_id: str, is_blocked: bool) -> dict[str, Any]:
        uid = parse_object_id(customer_id, "customer_id")
        doc = await self.repo.find_by_id(uid, include_password=False)
        if not doc:
            raise NotFoundError("Customer not found.", code="CUSTOMER_NOT_FOUND")
        if doc.get("role") == UserRole.ADMIN.value:
            raise BadRequestError("Admin accounts cannot be blocked here.", code="CANNOT_BLOCK_ADMIN")
        updated = await self.repo.update_user(
            uid,
            set_fields={"is_blocked": is_blocked, "updated_at": utc_now()},
        )
        assert updated is not None
        return serialize_user(updated)

    # --- Addresses ---
    async def list_addresses(self, user_id: str) -> list[dict[str, Any]]:
        uid = parse_object_id(user_id, "user_id")
        docs = await self.addresses_repo.list_by_user(uid)
        return [serialize_address(d) for d in docs]

    async def get_address_for_user(self, user_id: str, address_id: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        aid = parse_object_id(address_id, "address_id")
        doc = await self.addresses_repo.find_by_id_and_user(aid, uid)
        if not doc:
            raise NotFoundError("Delivery address not found.", code="ADDRESS_NOT_FOUND")
        return serialize_address(doc)

    async def create_address(self, user_id: str, payload: AddressCreateRequest) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        existing_count = await self.addresses_repo.count_by_user(uid)
        should_be_default = payload.is_default or existing_count == 0
        if should_be_default:
            await self.addresses_repo.clear_default_for_user(uid)

        now = utc_now()
        doc: dict[str, Any] = {
            "user_id": uid,
            "label": payload.label,
            "recipient_name": payload.recipient_name,
            "phone": payload.phone,
            "line1": payload.line1,
            "line2": payload.line2.strip() if payload.line2 else None,
            "city": payload.city,
            "district": (payload.district or payload.city).strip(),
            "state": payload.state,
            "pincode": payload.pincode,
            "email": payload.email,
            "landmark": payload.landmark.strip() if payload.landmark else None,
            "is_default": should_be_default,
            "created_at": now,
            "updated_at": now,
        }
        created = await self.addresses_repo.insert(doc)
        return serialize_address(created)

    async def update_address(
        self,
        user_id: str,
        address_id: str,
        payload: AddressUpdateRequest,
    ) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        aid = parse_object_id(address_id, "address_id")
        current = await self.addresses_repo.find_by_id_and_user(aid, uid)
        if not current:
            raise NotFoundError("Delivery address not found.", code="ADDRESS_NOT_FOUND")

        data = payload.model_dump(exclude_unset=True)
        updates: dict[str, Any] = {}
        for field in [
            "label",
            "recipient_name",
            "phone",
            "line1",
            "line2",
            "city",
            "district",
            "state",
            "pincode",
            "email",
            "landmark",
        ]:
            if field in data:
                val = data[field]
                updates[field] = val.strip() if isinstance(val, str) else val

        if data.get("is_default") is True:
            await self.addresses_repo.clear_default_for_user(uid)
            updates["is_default"] = True
        elif data.get("is_default") is False:
            updates["is_default"] = False

        if not updates:
            return serialize_address(current)

        updates["updated_at"] = utc_now()
        updated = await self.addresses_repo.update_by_id_and_user(aid, uid, updates)
        if not updated:
            raise NotFoundError("Delivery address not found.", code="ADDRESS_NOT_FOUND")
        return serialize_address(updated)

    async def set_default_address(self, user_id: str, address_id: str) -> dict[str, Any]:
        uid = parse_object_id(user_id, "user_id")
        aid = parse_object_id(address_id, "address_id")
        current = await self.addresses_repo.find_by_id_and_user(aid, uid)
        if not current:
            raise NotFoundError("Delivery address not found.", code="ADDRESS_NOT_FOUND")
        await self.addresses_repo.clear_default_for_user(uid)
        updated = await self.addresses_repo.update_by_id_and_user(
            aid, uid, {"is_default": True, "updated_at": utc_now()}
        )
        assert updated is not None
        return serialize_address(updated)

    async def delete_address(self, user_id: str, address_id: str) -> None:
        uid = parse_object_id(user_id, "user_id")
        aid = parse_object_id(address_id, "address_id")
        current = await self.addresses_repo.find_by_id_and_user(aid, uid)
        if not current:
            raise NotFoundError("Delivery address not found.", code="ADDRESS_NOT_FOUND")
        await self.addresses_repo.delete_by_id_and_user(aid, uid)
        if current.get("is_default"):
            remaining = await self.addresses_repo.list_by_user(uid)
            if remaining:
                await self.addresses_repo.update_by_id_and_user(
                    remaining[0]["_id"], uid, {"is_default": True, "updated_at": utc_now()}
                )
