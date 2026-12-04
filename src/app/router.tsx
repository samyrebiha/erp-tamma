import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { VehiclesPage } from '../features/vehicles/VehiclesPage';
import { VehicleDetailsPage } from '../features/vehicles/VehicleDetailsPage';
import { VehiclePrintCard } from '../features/vehicles/VehiclePrintCard';
import { SalesPage } from '../features/sales/SalesPage';
import { SaleDeliveryDocument } from '../features/sales/SaleDeliveryDocument';
import { CustomersPage } from '../features/customers/CustomersPage';
import { SuppliersPage } from '../features/suppliers/SuppliersPage';
import { ReportsPage } from '../features/reports/ReportsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { RentalsPage } from '../features/rentals/RentalsPage';
import { RentalContractPrint } from '../features/rentals/RentalContractPrint';
import { TradeInsPage } from '../features/trade-ins/TradeInsPage';
import { TradeInDocumentPrint } from '../features/trade-ins/TradeInDocumentPrint';
import { InstallmentsPage } from '../features/installments/InstallmentsPage';
import { PaymentReceiptPrint } from '../features/installments/PaymentReceiptPrint';
import { ExpensesPage } from '../features/expenses/ExpensesPage';
import { DebtorsPage } from '../features/debtors/DebtorsPage';
import { DebtorStatementPrint } from '../features/debtors/DebtorStatementPrint';
import { ShowroomExpensesPage } from '../features/showroom-expenses/ShowroomExpensesPage';
import { WorkersPage } from '../features/workers/WorkersPage';
import { WorkerStatementPrint } from '../features/workers/WorkerStatementPrint';
import { RevenuesPage } from '../features/revenues/RevenuesPage';
import { OnlineStoreManagerPage } from '../features/online-store/OnlineStoreManagerPage';
import { PublicStorefrontPage } from '../features/online-store/PublicStorefrontPage';

export const router = createBrowserRouter([
  // الصفحات داخل التخطيط العام (مع القائمة والشريط العلوي)
  {
    path: '/',
    element: <AppLayout />,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'vehicles',
        element: <VehiclesPage />,
      },
      {
        path: 'vehicles/:id',
        element: <VehicleDetailsPage />,
      },
      {
        path: 'sales',
        element: <SalesPage />,
      },
      {
        path: 'revenues',
        element: <RevenuesPage />,
      },
      {
        path: 'rentals',
        element: <RentalsPage />,
      },
      {
        path: 'trade-ins',
        element: <TradeInsPage />,
      },
      {
        path: 'debtors',
        element: <DebtorsPage />,
      },
      {
        path: 'installments',
        element: <InstallmentsPage />,
      },
      {
        path: 'expenses',
        element: <ExpensesPage />,
      },
      {
        path: 'showroom-expenses',
        element: <ShowroomExpensesPage />,
      },
      {
        path: 'workers',
        element: <WorkersPage />,
      },
      {
        path: 'customers',
        element: <CustomersPage />,
      },
      {
        path: 'suppliers',
        element: <SuppliersPage />,
      },
      {
        path: 'reports',
        element: <ReportsPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'online-store',
        element: <OnlineStoreManagerPage />,
      },
    ],
  },
  // صفحات الطباعة المستقلة A4 (بدون الشريط الجانبي لتكون نظيفة تماماً)
  {
    path: 'vehicles/:id/print',
    element: <VehiclePrintCard />,
  },
  {
    path: 'sales/:id/delivery-document',
    element: <SaleDeliveryDocument />,
  },
  {
    path: 'rentals/:id/contract',
    element: <RentalContractPrint />,
  },
  {
    path: 'trade-ins/:id/document',
    element: <TradeInDocumentPrint />,
  },
  {
    path: 'installments/:id/receipt',
    element: <PaymentReceiptPrint />,
  },
  {
    path: 'debtors/:id/print',
    element: <DebtorStatementPrint />,
  },
  {
    path: 'workers/:id/print',
    element: <WorkerStatementPrint />,
  },
  // واجهة المتجر الإلكتروني العام للزبائن (بدون الشريط الجانبي وبدون كلمة سر الإدارة)
  {
    path: 'store',
    element: <PublicStorefrontPage />,
  },
  // إعادة التوجيه الافتراضية
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

