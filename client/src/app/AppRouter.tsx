import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AccountLayout } from '../layouts/AccountLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { GuestOnly, RequireAdmin, RequireAuth } from './RouteGuards';

import { HomePage } from '../pages/HomePage';
import { LiveCatalogPage } from '../pages/services/LiveCatalogPage';
import { ListYourProducePage } from '../pages/services/ListYourProducePage';
import { BuyerInquiryPage } from '../pages/services/BuyerInquiryPage';
import { WhatWeDoPage } from '../pages/WhatWeDoPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProductRouteResolver } from '../pages/ProductDetailPage';
import { AboutPage } from '../pages/AboutPage';
import { QualityPage } from '../pages/QualityPage';
import { BlogPage } from '../pages/BlogPage';
import { ContactPage } from '../pages/ContactPage';
import { PrivacyPolicyPage } from '../pages/PrivacyPolicyPage';
import { TermsOfServicePage } from '../pages/TermsOfServicePage';
import { RefundPolicyPage } from '../pages/RefundPolicyPage';
import { ShippingPolicyPage } from '../pages/ShippingPolicyPage';
import { CookiePolicyPage } from '../pages/CookiePolicyPage';

import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { CheckoutPage } from '../features/checkout/pages/CheckoutPage';
import { OrderSuccessPage } from '../features/checkout/pages/OrderSuccessPage';
import { MyOrdersPage } from '../features/orders/pages/MyOrdersPage';
import { OrderDetailPage } from '../features/orders/pages/OrderDetailPage';
import { ProfilePage } from '../features/profile/pages/ProfilePage';
import { AddressesPage } from '../features/profile/pages/AddressesPage';
import { ChangePasswordPage } from '../features/profile/pages/ChangePasswordPage';

import { AdminDashboardPage } from '../admin/dashboard/pages/AdminDashboardPage';
import { AdminCategoriesPage } from '../admin/categories/pages/AdminCategoriesPage';
import { AdminProductsPage } from '../admin/products/pages/AdminProductsPage';
import { AdminStockPage } from '../admin/products/pages/AdminStockPage';
import { AdminOrdersPage } from '../admin/orders/pages/AdminOrdersPage';
import { AdminOrderDetailPage } from '../admin/orders/pages/AdminOrderDetailPage';
import { AdminReconciliationPage } from '../admin/orders/pages/AdminReconciliationPage';
import { AdminCourierPerformancePage } from '../admin/orders/pages/AdminCourierPerformancePage';
import { AdminCustomersPage } from '../admin/customers/pages/AdminCustomersPage';
import { AdminCustomerDetailPage } from '../admin/customers/pages/AdminCustomerDetailPage';
import { AdminSettingsPage } from '../admin/settings/pages/AdminSettingsPage';
import { AdminLanguagesPage } from '../admin/languages/pages/AdminLanguagesPage';
import { EnquiriesListPage } from '../admin/leads/pages/EnquiriesListPage';
import { ProduceListingsPage } from '../admin/leads/pages/ProduceListingsPage';
import { ContactMessagesPage } from '../admin/leads/pages/ContactMessagesPage';
import { AdminLiveCatalogPage } from '../admin/catalog/pages/AdminLiveCatalogPage';
import { AdminBlogPage } from '../admin/blog/pages/AdminBlogPage';
import { AdminBlogEditorPage } from '../admin/blog/pages/AdminBlogEditorPage';

export const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* Admin protected routes */}
      <Route element={<RequireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/courier-performance" element={<AdminCourierPerformancePage />} />
          <Route path="orders/reconciliation" element={<AdminReconciliationPage />} />
          <Route path="orders/:idOrNumber" element={<AdminOrderDetailPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="stock" element={<AdminStockPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
          <Route path="customers/:id" element={<AdminCustomerDetailPage />} />
          <Route path="languages" element={<AdminLanguagesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route
            path="leads/catalog-enquiries"
            element={<EnquiriesListPage source="catalog" />}
          />
          <Route
            path="leads/buyer-enquiries"
            element={<EnquiriesListPage source="direct" />}
          />
          <Route path="leads/produce-listings" element={<ProduceListingsPage />} />
          <Route path="leads/contact-messages" element={<ContactMessagesPage />} />
          <Route path="content/live-catalog" element={<AdminLiveCatalogPage />} />
          <Route path="content/blog" element={<AdminBlogPage />} />
          <Route path="content/blog/new" element={<AdminBlogEditorPage />} />
          <Route path="content/blog/:id/edit" element={<AdminBlogEditorPage />} />
        </Route>
      </Route>

      {/* Storefront & Account routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<HomePage />} />

        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<RequireAuth />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:orderNumber/success" element={<OrderSuccessPage />} />

          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<Navigate to="/account/orders" replace />} />
            <Route path="orders" element={<MyOrdersPage />} />
            <Route path="orders/:idOrNumber" element={<OrderDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="addresses" element={<AddressesPage />} />
            <Route path="password" element={<ChangePasswordPage />} />
          </Route>
        </Route>

        {/* Farmer-support services */}
        <Route path="/services/live-catalog" element={<LiveCatalogPage />} />
        <Route path="/services/list-your-produce" element={<ListYourProducePage />} />
        <Route path="/services/buyer-inquiry" element={<BuyerInquiryPage />} />
        <Route path="/what-we-do" element={<WhatWeDoPage />} />

        {/* DorReach Own Products */}
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/honey" element={<ProductRouteResolver forcedSlug="honey" />} />
        <Route path="/products/ghee" element={<ProductRouteResolver forcedSlug="ghee" />} />
        <Route
          path="/products/red-chilli"
          element={<ProductRouteResolver forcedSlug="red-chilli" />}
        />
        <Route
          path="/products/natural-oils"
          element={<ProductRouteResolver forcedSlug="natural-oils" />}
        />
        <Route path="/products/:slug" element={<ProductRouteResolver />} />

        {/* About Us & Quality Promise */}
        <Route path="/about" element={<AboutPage />} />
        <Route path="/about-us" element={<Navigate to="/about" replace />} />
        <Route path="/quality-promise" element={<QualityPage />} />
        <Route path="/quality" element={<Navigate to="/quality-promise" replace />} />

        {/* Blog & Contact */}
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Legal */}
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/terms" element={<TermsOfServicePage />} />
        <Route path="/terms-of-service" element={<Navigate to="/terms" replace />} />
        <Route path="/refund-policy" element={<RefundPolicyPage />} />
        <Route path="/shipping-policy" element={<ShippingPolicyPage />} />
        <Route path="/cookie-policy" element={<CookiePolicyPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};
