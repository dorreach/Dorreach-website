from dataclasses import dataclass


@dataclass(frozen=True)
class ReservationItem:
    product_id: str
    sku: str
    quantity: int
    product_name: str = ""
