
import React, { useState, useEffect } from 'react';
import ComboBox from './ComboBox';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { formatDate } from '../../utils/dateUtils';
const { ipcRenderer } = window.require ? window.require('electron') : { ipcRenderer: null };


function EditAssetModal({ open, asset, onClose, onSave, statusOptions, custodians, assets = [], onCustodiansRefresh }) {
  // Debug: Log asset object to check date values
  console.log('[EditAssetModal] asset:', asset);

  // Helper to get custodian object by id
  function getCustodianById(id) {
    if (!id) return null;
    return (custodians || []).find(c => c.id === id) || null;
  }

  // When opening, set form.custodian to the best available object or string
  const getInitialForm = () => {
    if (!asset) return {};
    let custodianObj = null;
    let custodianId = asset.custodian_id || null;
    if (custodianId) {
      custodianObj = getCustodianById(custodianId);
    } else if (asset.custodian || asset.custodian_name) {
      // Try to find by name
      const name = asset.custodian_name || asset.custodian;
      custodianObj = (custodians || []).find(c => c.name === name) || name;
      custodianId = typeof custodianObj === 'object' && custodianObj.id ? custodianObj.id : null;
    }
    return {
      id: asset.id,
      name: asset.name || asset.asset_name || '',
      asset_name: asset.asset_name || asset.name || '',
      category: asset.category || '',
      subcategory: asset.subcategory || '',
      serial_number: asset.serial_number || '',
      department: asset.department || '',
      status: asset.status || '',
      acquisition_date: asset.acquisition_date || '',
      location: asset.location || '',
      custodian: custodianObj || '',
      custodian_id: custodianId,
      updated_at: asset.updated_at || '',
      purchase_cost: asset.purchase_cost || '',
      useful_life: asset.useful_life || '',
      depreciation_method: asset.depreciation_method || '',
      annual_depreciation: asset.annual_depreciation || '',
      accumulated_depreciation: asset.accumulated_depreciation || '',
      book_value: asset.book_value || '',
      supplier: asset.supplier || '',
      supplier_contact_person: asset.supplier_contact_person || '',
      supplier_contact_number: asset.supplier_contact_number || '',
      supplier_email: asset.supplier_email || '',
      supplier_address: asset.supplier_address || '',
      document_number: asset.document_number || '',
      date_supplied: asset.date_supplied || '',
      warranty_details: asset.warranty_details || '',
      description: asset.description || '',
      remarks: asset.remarks || ''
    };
  };

  // useState for form must be declared before any code that uses 'form'
  const [form, setForm] = useState(getInitialForm());

  // Helper to ensure date is in YYYY-MM-DD for input type=date, robust for MM-DD-YYYY and DD-MM-YYYY
  function toInputDate(val) {
    if (!val) return '';
    // If already in YYYY-MM-DD, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    // If in MM-DD-YYYY or DD-MM-YYYY
    if (/^\d{2}-\d{2}-\d{4}$/.test(val)) {
      const [a, b, y] = val.split('-');
      // If both a and b <= 12, prefer MM-DD-YYYY (US style)
      if (parseInt(a, 10) <= 12 && parseInt(b, 10) <= 12) {
        // Ambiguous, but default to MM-DD-YYYY
        return `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`;
      } else if (parseInt(a, 10) <= 12) {
        // MM-DD-YYYY
        return `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`;
      } else {
        // DD-MM-YYYY
        return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
      }
    }
    // If in MM/DD/YYYY or DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
      const [a, b, y] = val.split('/');
      // If both a and b <= 12, prefer MM/DD/YYYY
      if (parseInt(a, 10) <= 12 && parseInt(b, 10) <= 12) {
        return `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`;
      } else if (parseInt(a, 10) <= 12) {
        return `${y}-${a.padStart(2, '0')}-${b.padStart(2, '0')}`;
      } else {
        return `${y}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
      }
    }
    // If in ISO string or Date object, extract date part only (no timezone shift)
    if (typeof val === 'string' && val.includes('T')) {
      return val.split('T')[0];
    }
    // Fallback: try to parse as Date, but avoid timezone shift by using the parts directly
    // Only use Date parsing if val is not ambiguous
    // If val is a Date object
    if (val instanceof Date) {
      const yyyy = val.getFullYear();
      const mm = String(val.getMonth() + 1).padStart(2, '0');
      const dd = String(val.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
    // If val is a string like '2025-08-11', return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    // Otherwise, return empty string to avoid wrong date
    return '';
  }

  // Always convert for input fields before rendering, after form is initialized
  let acquisitionDateInput = '';
  let dateSuppliedInput = '';
  // Only run this logic after form is initialized (inside the component, after useState)
  // Place this logic after the useState hook and before the return statement
  React.useEffect(() => {}, []); // dummy to ensure hooks order
  if (typeof form !== 'undefined' && form && typeof form === 'object') {
    acquisitionDateInput = toInputDate(form.acquisition_date);
    dateSuppliedInput = toInputDate(form.date_supplied);
  }
  useEffect(() => {
    setForm(getInitialForm());
    // eslint-disable-next-line
  }, [asset, custodians]);

  // Get unique categories and subcategories from assets table via IPC
  const [mainCategories, setMainCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);

  useEffect(() => {
    if (open && (window.electron && window.electron.ipcRenderer)) {
      window.electron.ipcRenderer.invoke('get-asset-categories').then((categories) => {
        setMainCategories(categories);
      });
    }
  }, [open]);

  useEffect(() => {
    if (open && form.category && (window.electron && window.electron.ipcRenderer)) {
      window.electron.ipcRenderer.invoke('get-category-subcategories', form.category).then((subcategories) => {
        setSubCategories(subcategories);
      });
    } else {
      setSubCategories([]);
    }
  }, [open, form.category]);
  // Depreciation logic
  useEffect(() => {
    const cost = parseFloat(form.purchase_cost) || 0;
    const life = parseFloat(form.useful_life) || 0;
    let annual = 0, accumulated = 0, book = 0;
    if (cost && life) {
      annual = +(cost / life).toFixed(2);
      let years = 0;
      if (form.acquisition_date) {
        const acq = new Date(form.acquisition_date);
        const now = new Date();
        years = now.getFullYear() - acq.getFullYear();
        if (now.getMonth() < acq.getMonth() || (now.getMonth() === acq.getMonth() && now.getDate() < acq.getDate())) years--;
        years = Math.max(0, Math.min(years, life));
      }
      accumulated = +(annual * years).toFixed(2);
      book = +(cost - accumulated).toFixed(2);
    }
    setForm(f => ({ ...f, annual_depreciation: annual, accumulated_depreciation: accumulated, book_value: book < 0 ? 0 : book }));
    // eslint-disable-next-line
  }, [form.purchase_cost, form.useful_life, form.acquisition_date]);

  // Helper to add department if new (mirrors AddAssetModal)
  const departments = Array.from(new Set((assets || []).map(a => a.department).filter(Boolean)));
  const handleChange = async e => {
    // Debug: Log every change event
    console.log('[EditAssetModal][handleChange] Event:', e);
    // Support ComboBox custom event for custodian selection
    if (e && e.target && e.target.name === 'custodian') {
      let custodianObj = e.target.value;
      let custodianName = '';
      let custodianId = null;
      console.log('[EditAssetModal][handleChange] ComboBox value:', custodianObj, 'Type:', typeof custodianObj);
      if (custodianObj && typeof custodianObj === 'object' && custodianObj.id) {
        custodianName = custodianObj.name;
        custodianId = Number(custodianObj.id);
        console.log('[EditAssetModal][handleChange] Selected existing custodian:', custodianName, 'ID:', custodianId);
      } else if (typeof custodianObj === 'string') {
        custodianName = custodianObj;
        // Try to find the selected custodian object by name
        const match = (custodians || []).find(c => (typeof c === 'object' ? c.name : c) === custodianObj);
        if (match && match.id) {
          custodianId = Number(match.id);
          console.log('[EditAssetModal][handleChange] Matched typed name to existing custodian:', custodianName, 'ID:', custodianId);
        } else {
          console.log('[EditAssetModal][handleChange] New custodian name entered:', custodianName);
        }
      }
      setForm(f => {
        const newForm = { ...f, custodian: custodianName, custodian_id: custodianId };
        console.log('[EditAssetModal][handleChange] Updated form state (custodian change):', newForm);
        return newForm;
      });
      return;
    }
    const { name, value, type } = e.target;
    let newValue = value;
    if (type === 'number') {
      newValue = value === '' ? '' : Number(value);
    }
    // If department field, check and add new department if needed
    if (name === 'department') {
      setForm(f => {
        const newForm = { ...f, [name]: newValue };
        console.log('[EditAssetModal][handleChange] Updated form state (department change):', newForm);
        return newForm;
      });
      if (newValue && !departments.includes(newValue) && newValue !== '__custom__') {
        try {
          if (window.electron && window.electron.ipcRenderer) {
            await window.electron.ipcRenderer.invoke('add-department', newValue);
          } else if (ipcRenderer) {
            await ipcRenderer.invoke('add-department', newValue);
          }
        } catch (err) { /* ignore duplicate or error */ }
      }
      return;
    }
    setForm(f => {
      const newForm = { ...f, [name]: newValue };
      console.log('[EditAssetModal][handleChange] Updated form state (other field):', newForm);
      return newForm;
    });
  };

  const handleSave = async () => {
    if (!form.name || !form.serial_number || !form.purchase_cost) {
      alert('Name, Serial Number, and Purchase Cost are required.');
      return;
    }
    console.log('[EditAssetModal][handleSave] form state before save:', form);
    let custodian_id = form.custodian_id || null;
    let custodian_name = form.custodian;
    let addedNewCustodian = false;
    if (form.custodian && typeof form.custodian === 'object' && form.custodian.name) {
      custodian_name = form.custodian.name;
      custodian_id = form.custodian.id;
      console.log('[EditAssetModal][handleSave] Using selected custodian object:', form.custodian);
    }
    if (form.custodian && typeof form.custodian === 'string' && form.custodian.trim() !== '') {
      // If no custodian_id, try to find or create
      if (!custodian_id) {
        const match = (custodians || []).find(c => (typeof c === 'object' ? c.name : c) === form.custodian);
        if (match && match.id) {
          custodian_id = Number(match.id);
          console.log('[EditAssetModal][handleSave] Matched typed name to existing custodian:', form.custodian, 'ID:', custodian_id);
        } else if (ipcRenderer) {
          // Create new custodian and get its id
          try {
            const newId = await ipcRenderer.invoke('add-custodian', { name: form.custodian });
            custodian_id = Number(newId);
            addedNewCustodian = true;
            console.log('[EditAssetModal][handleSave] Added new custodian:', form.custodian, 'New ID:', custodian_id);
          } catch (e) {
            alert('Failed to add new custodian.');
            return;
          }
        }
      }
    } else if (!form.custodian) {
      custodian_id = null;
      custodian_name = null;
      console.log('[EditAssetModal][handleSave] No custodian selected or entered.');
    }
    // Always use the value from the 'Asset Name' input for asset_name
    if (typeof custodian_id !== 'number' && custodian_id !== null) {
      try {
        custodian_id = Number(custodian_id);
        if (isNaN(custodian_id)) custodian_id = null;
      } catch (e) {
        custodian_id = null;
      }
    }
    console.log('[EditAssetModal][handleSave] Saving asset with custodian_id:', custodian_id, 'Type:', typeof custodian_id);
    const assetToSave = {
      ...form,
      asset_name: form.name || '', // force asset_name to match the input
      custodian: custodian_name,
      custodian_id,
      id: form.id
    };
    console.log('[EditAssetModal][handleSave] Final assetToSave:', assetToSave);
    onSave(assetToSave);
    // If a new custodian was added, refresh custodians list in parent
    if (addedNewCustodian && typeof onCustodiansRefresh === 'function') {
      console.log('[EditAssetModal][handleSave] Refreshing custodians list after adding new custodian.');
      onCustodiansRefresh();
    }
  };

  if (!open) return null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Edit Asset</DialogTitle>
      <DialogContent dividers>
        <form className="assets-form assets-add-scroll-animate" onSubmit={async e => { e.preventDefault(); await handleSave(); }} autoComplete="off">
          <h3>Asset Identification</h3>
          <div className="assets-form-group"><label>Asset Name</label><input name="name" value={form.name||''} onChange={handleChange} required /></div>
          <div className="assets-form-group"><label>Serial Number</label><input name="serial_number" value={form.serial_number||''} onChange={handleChange} required /></div>
          <div className="assets-form-group"><label>Status</label>
            <select name="status" value={form.status||''} onChange={handleChange} className="assets-filter-select">
              <option value="">Select status</option>
              {(statusOptions||[]).map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <div className="assets-form-group" style={{position:'relative'}}>
            <label>Category</label>
            <select
              name="category"
              value={form.category || ''}
              onChange={handleChange}
              className="assets-filter-select"
            >
              <option value="">Select category</option>
              {mainCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="assets-form-group" style={{position:'relative'}}>
            <label>Sub-Category</label>
            <select
              name="subcategory"
              value={form.subcategory || ''}
              onChange={handleChange}
              className="assets-filter-select"
            >
              <option value="">Select sub-category</option>
              {subCategories.map(subcat => (
                <option key={subcat} value={subcat}>{subcat}</option>
              ))}
            </select>
          </div>
          <div className="assets-form-group"><label>Description</label><input name="description" value={form.description||''} onChange={handleChange} /></div>
          <h3>Acquisition & Documentation</h3>
          <div className="assets-form-group"><label>Acquisition Date</label><input name="acquisition_date" type="date" value={acquisitionDateInput} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Document/Receipt Number</label><input name="document_number" value={form.document_number||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Date Supplied</label><input name="date_supplied" type="date" value={dateSuppliedInput} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Warranty Details</label><input name="warranty_details" value={form.warranty_details||''} onChange={handleChange} /></div>
          <h3>Assignment & Location</h3>
          <div className="assets-form-group"><label>Department</label><input name="department" value={form.department||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Location</label><input name="location" value={form.location||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Custodian/In-charge</label>
            <ComboBox
              name="custodian"
              value={form.custodian || ''}
              onChange={handleChange}
              options={(custodians||[])}
              getOptionLabel={c => c && typeof c === 'object' ? `${c.name}${c.email ? ' ('+c.email+')' : ''}` : c}
              getOptionValue={c => c} // Pass the full object as value
              placeholder="Select or type custodian"
            />
          </div>
          <h3>Financial Information</h3>
          <div className="assets-form-group"><label>Purchase Cost</label><input name="purchase_cost" type="number" step="0.01" value={form.purchase_cost||''} onChange={handleChange} required /></div>
          <div className="assets-form-group"><label>Useful Life (years)</label><input name="useful_life" type="number" step="1" value={form.useful_life||''} onChange={handleChange} /></div>
          <div style={{fontWeight:700,margin:'16px 0 8px'}}>Depreciation Details</div>
          <div className="assets-form-group"><label>Annual Depreciation</label><input value={form.annual_depreciation||''} readOnly tabIndex={-1} /></div>
          <div className="assets-form-group"><label>Accumulated Depreciation</label><input value={form.accumulated_depreciation||''} readOnly tabIndex={-1} /></div>
          <div className="assets-form-group"><label>Book Value</label><input value={form.book_value||''} readOnly tabIndex={-1} /></div>
          <h3>Supplier Information</h3>
          <div style={{fontWeight:700,margin:'16px 0 8px'}}>Supplier Details</div>
          <div className="assets-form-group"><label>Supplier Name</label><input name="supplier" value={form.supplier||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Contact Person</label><input name="supplier_contact_person" value={form.supplier_contact_person||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Contact Number</label><input name="supplier_contact_number" value={form.supplier_contact_number||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Email Address</label><input name="supplier_email" value={form.supplier_email||''} onChange={handleChange} /></div>
          <div className="assets-form-group"><label>Address</label><input name="supplier_address" value={form.supplier_address||''} onChange={handleChange} /></div>
          <DialogActions>
            <Button onClick={onClose} color="secondary">Cancel</Button>
            <Button type="submit" color="primary" variant="contained">Save</Button>
          </DialogActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default EditAssetModal;

// Helper to format date as MM-DD-YYYY
function formatDisplayDate(dateValue) {
  if (!dateValue) return '-';
  let dateObj = null;
  if (dateValue instanceof Date) {
    dateObj = dateValue;
  } else if (typeof dateValue === 'string') {
    const parsed = new Date(dateValue);
    if (!isNaN(parsed.getTime())) {
      dateObj = parsed;
    } else {
      return dateValue;
    }
  } else {
    return '-';
  }
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  return `${mm}-${dd}-${yyyy}`;
}


