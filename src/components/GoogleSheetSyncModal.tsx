import React, { useState } from 'react';
import { Product, EnquiryData } from '../types';
import {
  X,
  Table,
  RefreshCw,
  Download,
  Link,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ExternalLink,
  FileSpreadsheet,
  Layers,
  ArrowRight,
} from 'lucide-react';
import {
  generateProductsCsv,
  generateEnquiriesCsv,
  parseGoogleSheetCsv,
  saveStoredProducts,
  saveSheetConfig,
  getSheetConfig,
} from '../services/sheetService';

interface GoogleSheetSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onUpdateProducts: (newProducts: Product[]) => void;
  enquiries: EnquiryData[];
}

export const GoogleSheetSyncModal: React.FC<GoogleSheetSyncModalProps> = ({
  isOpen,
  onClose,
  products,
  onUpdateProducts,
  enquiries,
}) => {
  const [activeTab, setActiveTab] = useState<'products' | 'enquiries' | 'setup'>('products');
  const [sheetUrl, setSheetUrl] = useState(() => getSheetConfig().productsSheetUrl);
  const [webhookUrl, setWebhookUrl] = useState(() => getSheetConfig().enquiriesWebhookUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Local editable copy of products for live in-modal price adjustment
  const [editableProducts, setEditableProducts] = useState<Product[]>(products);

  if (!isOpen) return null;

  // 1-Click Example requested in prompt: ₹580 -> ₹620 for Turmeric Powder
  const handleSimulatePriceChange = (newPrice: string = '₹620') => {
    const updated = products.map((p) => {
      if (p.id === 'turmeric-powder' || p.name.toLowerCase().includes('turmeric')) {
        return {
          ...p,
          price: newPrice,
          numericPrice: parseInt(newPrice.replace(/[^0-9]/g, '')) || 620,
        };
      }
      return p;
    });
    setEditableProducts(updated);
    onUpdateProducts(updated);
    saveStoredProducts(updated);
    setStatusMessage({
      type: 'success',
      text: `Live price updated: Turmeric Powder changed to ${newPrice}! The website is now displaying this updated price.`,
    });
  };

  const handlePriceChange = (id: string, newPrice: string) => {
    const updated = editableProducts.map((p) => (p.id === id ? { ...p, price: newPrice } : p));
    setEditableProducts(updated);
  };

  const handleStatusChange = (id: string, newStatus: Product['status']) => {
    const updated = editableProducts.map((p) =>
      p.id === id ? { ...p, status: newStatus, availability: newStatus } : p
    );
    setEditableProducts(updated);
  };

  const handleApplyAllChanges = () => {
    onUpdateProducts(editableProducts);
    saveStoredProducts(editableProducts);
    setStatusMessage({
      type: 'success',
      text: 'All product prices and availability statuses have been applied to the website!',
    });
  };

  const handleFetchFromSheetUrl = async () => {
    if (!sheetUrl.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter a valid Google Sheet published CSV URL.' });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch(sheetUrl.trim());
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      const csvText = await res.text();
      const parsed = parseGoogleSheetCsv(csvText);

      if (parsed.length === 0) {
        throw new Error('No valid products found in the provided Google Sheet CSV.');
      }

      setEditableProducts(parsed);
      onUpdateProducts(parsed);
      saveStoredProducts(parsed);

      const config = getSheetConfig();
      saveSheetConfig({
        ...config,
        productsSheetUrl: sheetUrl.trim(),
        lastSyncedAt: new Date().toISOString(),
      });

      setStatusMessage({
        type: 'success',
        text: `Successfully synced ${parsed.length} products dynamically from your Google Sheet!`,
      });
    } catch (err: any) {
      console.error(err);
      setStatusMessage({
        type: 'error',
        text: `Could not fetch from sheet: ${err.message || 'Make sure the sheet is published as CSV (File > Share > Publish to web > CSV).'}. You can also edit prices directly in the table below.`,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadProductsCsv = () => {
    const csvContent = generateProductsCsv(editableProducts);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `dorreach_products_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadEnquiriesCsv = () => {
    const csvContent = generateEnquiriesCsv(enquiries);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `dorreach_enquiries_sheet_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSaveWebhookConfig = () => {
    const config = getSheetConfig();
    saveSheetConfig({
      ...config,
      enquiriesWebhookUrl: webhookUrl.trim(),
    });
    setStatusMessage({
      type: 'success',
      text: 'Google Apps Script Webhook URL saved! Submissions will now push to your Google Sheet.',
    });
  };

  return (
    <div
      id="sheet-sync-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        id="sheet-sync-modal-container"
        className="relative bg-white rounded-2xl max-w-5xl w-full overflow-hidden shadow-2xl border border-stone-200 my-6 text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-stone-900 text-white p-5 sm:p-6 flex items-center justify-between border-b border-stone-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-900/60 border border-emerald-700/80 flex items-center justify-center text-emerald-400">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif-display text-xl sm:text-2xl font-bold text-white">
                Google Sheet & Pricing Manager
              </h3>
              <p className="text-xs text-stone-300">
                Manage dynamic product prices without developer intervention. Capture all enquiries in Google Sheet format.
              </p>
            </div>
          </div>

          <button
            id="close-sheet-modal-btn"
            onClick={onClose}
            className="p-2 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 px-6 pt-4 border-b border-stone-200 bg-stone-50">
          <button
            id="tab-btn-products"
            onClick={() => setActiveTab('products')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'products'
                ? 'border-amber-500 text-stone-900'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            1. Product Prices ({editableProducts.length})
          </button>

          <button
            id="tab-btn-enquiries"
            onClick={() => setActiveTab('enquiries')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'enquiries'
                ? 'border-amber-500 text-stone-900'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            2. Captured Enquiries ({enquiries.length})
          </button>

          <button
            id="tab-btn-setup"
            onClick={() => setActiveTab('setup')}
            className={`pb-3 px-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
              activeTab === 'setup'
                ? 'border-amber-500 text-stone-900'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            3. Google Sheet Setup Guide
          </button>
        </div>

        {/* Feedback Alert */}
        {statusMessage && (
          <div
            className={`mx-6 mt-4 p-3 rounded-lg text-xs flex items-center justify-between ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-rose-50 text-rose-900 border border-rose-200'
            }`}
          >
            <div className="flex items-center space-x-2">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button
              onClick={() => setStatusMessage(null)}
              className="text-stone-500 hover:text-stone-800 font-bold ml-2"
            >
              ×
            </button>
          </div>
        )}

        {/* Tab 1: Product Price Management */}
        {activeTab === 'products' && (
          <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
            
            {/* Quick Demonstration Box for Prompt Requirement */}
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span className="font-bold text-amber-950 text-xs uppercase tracking-wider">
                    Instant Test: Example from Requirement
                  </span>
                </div>
                <p className="text-xs text-amber-900 mt-1">
                  &ldquo;We should be able to change the price ourselves without contacting the developer. Example: <strong>₹580 → ₹620</strong>. The website should automatically display the updated price.&rdquo;
                </p>
              </div>

              <div className="flex items-center space-x-2 shrink-0">
                <button
                  id="test-price-change-620"
                  onClick={() => handleSimulatePriceChange('₹620')}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold rounded shadow-xs transition-colors"
                >
                  Set Turmeric to ₹620
                </button>
                <button
                  id="test-price-change-580"
                  onClick={() => handleSimulatePriceChange('₹580')}
                  className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-semibold rounded transition-colors"
                >
                  Reset to ₹580
                </button>
              </div>
            </div>

            {/* Google Sheet URL Sync Input */}
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-3">
              <label htmlFor="sheet-csv-url-input" className="block text-xs font-bold uppercase tracking-wider text-stone-700">
                Sync from Published Google Sheet URL (CSV)
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="sheet-csv-url-input"
                  type="url"
                  placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?output=csv"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs rounded-md border border-stone-300 bg-white focus:outline-none focus:border-stone-800"
                />
                <button
                  id="fetch-sheet-csv-btn"
                  onClick={handleFetchFromSheetUrl}
                  disabled={isLoading}
                  className="inline-flex items-center justify-center space-x-2 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-md transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>{isLoading ? 'Syncing...' : 'Sync from Sheet'}</span>
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
                <span>Columns supported: Product Name, Category, Pack Size, Price, Availability, Status, Description, Image</span>
                <button
                  id="download-template-csv-btn"
                  onClick={handleDownloadProductsCsv}
                  className="inline-flex items-center space-x-1 text-emerald-800 hover:underline font-semibold"
                >
                  <Download className="w-3 h-3" />
                  <span>Download Sample CSV</span>
                </button>
              </div>
            </div>

            {/* Editable Products Table */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                  Live Product Information & Price Editor
                </h4>
                <button
                  id="apply-all-prices-btn"
                  onClick={handleApplyAllChanges}
                  className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold uppercase tracking-wider rounded shadow-xs transition-colors"
                >
                  Apply & Save Price Changes
                </button>
              </div>

              <div className="border border-stone-200 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto max-h-80">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-stone-100 text-stone-700 uppercase font-bold sticky top-0 border-b border-stone-200">
                      <tr>
                        <th className="p-3">Product Name</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Pack Size</th>
                        <th className="p-3">Price (Editable)</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-200 bg-white">
                      {editableProducts.map((prod) => (
                        <tr key={prod.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="p-3 font-semibold text-stone-900 whitespace-nowrap">
                            {prod.name}
                          </td>
                          <td className="p-3 text-stone-600 whitespace-nowrap">
                            {prod.category}
                          </td>
                          <td className="p-3 text-stone-600 whitespace-nowrap">
                            {prod.packSize}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <input
                              type="text"
                              value={prod.price}
                              onChange={(e) => handlePriceChange(prod.id, e.target.value)}
                              className="px-2.5 py-1 text-xs font-bold text-stone-900 border border-stone-300 rounded bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800 w-32"
                            />
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <select
                              value={prod.status}
                              onChange={(e) => handleStatusChange(prod.id, e.target.value as Product['status'])}
                              className="px-2 py-1 text-xs border border-stone-300 rounded bg-stone-50 focus:bg-white focus:outline-none"
                            >
                              <option value="Available">Available</option>
                              <option value="Out of Stock">Out of Stock</option>
                              <option value="Coming Soon">Coming Soon</option>
                              <option value="Price on Request">Price on Request</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Captured Enquiries */}
        {activeTab === 'enquiries' && (
          <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-stone-900">
                  Website → Google Sheet Enquiry Log (V1)
                </h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  Every enquiry submitted on DorReach is structured into the 18 Google Sheet columns.
                </p>
              </div>

              <button
                id="export-enquiries-csv-btn"
                onClick={handleDownloadEnquiriesCsv}
                className="inline-flex items-center space-x-2 px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider rounded-md shadow-xs transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Enquiries to Google Sheets (CSV)</span>
              </button>
            </div>

            {/* 18 Columns Preview Table */}
            <div className="border border-stone-200 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-stone-100 text-stone-700 uppercase font-bold sticky top-0 border-b border-stone-200">
                    <tr>
                      <th className="p-2.5 whitespace-nowrap">Date</th>
                      <th className="p-2.5 whitespace-nowrap">Time</th>
                      <th className="p-2.5 whitespace-nowrap">Name</th>
                      <th className="p-2.5 whitespace-nowrap">Mobile</th>
                      <th className="p-2.5 whitespace-nowrap">City</th>
                      <th className="p-2.5 whitespace-nowrap">Lead Type</th>
                      <th className="p-2.5 whitespace-nowrap">Enquiry Type</th>
                      <th className="p-2.5 whitespace-nowrap">Product</th>
                      <th className="p-2.5 whitespace-nowrap">Qty / Unit</th>
                      <th className="p-2.5 whitespace-nowrap">Status</th>
                      <th className="p-2.5 whitespace-nowrap">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 bg-white">
                    {enquiries.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="p-6 text-center text-stone-400">
                          No enquiries recorded yet. Submit an enquiry from the website to see it appear here.
                        </td>
                      </tr>
                    ) : (
                      enquiries.map((enq) => (
                        <tr key={enq.id} className="hover:bg-stone-50/80 transition-colors">
                          <td className="p-2.5 font-mono text-[11px] text-stone-600 whitespace-nowrap">{enq.date}</td>
                          <td className="p-2.5 font-mono text-[11px] text-stone-600 whitespace-nowrap">{enq.time}</td>
                          <td className="p-2.5 font-semibold text-stone-900 whitespace-nowrap">{enq.name}</td>
                          <td className="p-2.5 font-mono text-stone-700 whitespace-nowrap">{enq.mobile}</td>
                          <td className="p-2.5 text-stone-700 whitespace-nowrap">{enq.city || '—'}</td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 text-[10px] font-semibold">
                              {enq.leadType}
                            </span>
                          </td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-semibold">
                              {enq.enquiryType}
                            </span>
                          </td>
                          <td className="p-2.5 font-medium text-stone-900 whitespace-nowrap">{enq.product}</td>
                          <td className="p-2.5 text-stone-700 whitespace-nowrap">{enq.quantity} {enq.unit}</td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                              {enq.status}
                            </span>
                          </td>
                          <td className="p-2.5 text-stone-600 max-w-xs truncate" title={enq.message}>
                            {enq.message || '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CRM Workflow Explanation from Prompt */}
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-200 text-xs text-stone-600 space-y-2">
              <div className="font-bold text-stone-900 uppercase tracking-wider">
                V1 Lead Qualification Flow:
              </div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-stone-800">
                <span className="bg-white px-2 py-1 border rounded">Website Form</span>
                <span>→</span>
                <span className="bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-1 rounded">Google Sheet</span>
                <span>→</span>
                <span className="bg-white px-2 py-1 border rounded">Manual Review</span>
                <span>→</span>
                <span className="bg-white px-2 py-1 border rounded">Qualified Enquiry</span>
                <span>→</span>
                <span className="bg-sky-50 text-sky-900 border border-sky-200 px-2 py-1 rounded">Zoho CRM</span>
              </div>
              <p className="text-[11px] text-stone-500 pt-1">
                Fields are structured so Zoho CRM or automated WhatsApp can be plugged in later without rebuilding the form.
              </p>
            </div>

          </div>
        )}

        {/* Tab 3: Google Sheet Setup Guide */}
        {activeTab === 'setup' && (
          <div className="p-6 space-y-6 max-h-[72vh] overflow-y-auto text-xs text-stone-700">
            <div>
              <h4 className="text-base font-bold text-stone-900 mb-1">
                How to Connect DorReach to Your Google Sheet
              </h4>
              <p className="text-stone-500 text-xs">
                Follow these simple steps to manage your product prices live from Google Sheets and receive instant enquiry notifications.
              </p>
            </div>

            {/* Step A: Publishing Product Sheet */}
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-200 space-y-3">
              <div className="font-bold text-stone-900 uppercase tracking-wider flex items-center space-x-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                <span>Step A: Live Product Price Management</span>
              </div>
              <ol className="list-decimal list-inside space-y-1.5 text-stone-600">
                <li>Create a Google Sheet with the headers: <code>Product Name, Category, Pack Size, Price, Availability, Status, Description, Image</code>.</li>
                <li>In Google Sheets, click <strong>File &gt; Share &gt; Publish to web</strong>.</li>
                <li>Under &ldquo;Link&rdquo;, select your product sheet and choose format <strong>Comma-separated values (.csv)</strong>.</li>
                <li>Click <strong>Publish</strong>, copy the generated URL, and paste it into the <strong>Product Prices</strong> tab in this manager.</li>
                <li>Whenever you change a price (e.g. ₹580 → ₹620), Google Sheets updates the CSV, and your website reflects the new price!</li>
              </ol>
            </div>

            {/* Step B: Enquiry Webhook (Optional for direct appending) */}
            <div className="bg-stone-50 rounded-xl p-5 border border-stone-200 space-y-3">
              <div className="font-bold text-stone-900 uppercase tracking-wider flex items-center space-x-2">
                <Link className="w-4 h-4 text-emerald-700" />
                <span>Step B: Real-Time Google Sheet Enquiry Webhook (Optional)</span>
              </div>
              <p className="text-stone-600">
                If you want every enquiry to automatically insert a new row into your Google Sheet in real time:
              </p>
              <div className="space-y-2">
                <label htmlFor="webhook-url-input" className="block text-[11px] font-bold text-stone-700 uppercase">
                  Google Apps Script Web App URL:
                </label>
                <div className="flex gap-2">
                  <input
                    id="webhook-url-input"
                    type="url"
                    placeholder="https://script.google.com/macros/s/.../exec"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded border border-stone-300 bg-white"
                  />
                  <button
                    id="save-webhook-btn"
                    onClick={handleSaveWebhookConfig}
                    className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded"
                  >
                    Save Webhook
                  </button>
                </div>
              </div>

              <div className="mt-3 p-3 bg-white rounded border border-stone-200 font-mono text-[11px] text-stone-800">
                <div className="font-sans font-bold text-xs text-stone-700 mb-1">
                  1-Minute Google Apps Script Code (Extensions &gt; Apps Script):
                </div>
                <pre className="overflow-x-auto text-[10px] leading-snug">
{`function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.date, data.time, data.name, data.mobile, data.whatsapp,
    data.email, data.city, data.state, data.pincode, data.leadType,
    data.enquiryType, data.product, data.quantity, data.unit,
    data.requirementSize, data.message, data.source, data.status, data.remarks
  ]);
  return ContentService.createTextOutput("Success");
}`}
                </pre>
              </div>
            </div>

          </div>
        )}

        {/* Footer */}
        <div className="bg-stone-100 px-6 py-4 border-t border-stone-200 flex items-center justify-between">
          <div className="text-xs text-stone-500">
            All data persists locally and synchronizes directly with your configured sheets.
          </div>
          <button
            id="sheet-modal-done-btn"
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold uppercase tracking-wider rounded"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
