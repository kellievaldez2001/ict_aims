

import React, { useState, useEffect } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import ComboBox from './ComboBox';



function AddAssetAcquisitionModal({ open, onClose, onSubmit, isEdit, initialAcquisition }) {
  // Subcategories for each category
  // Dynamic subcategory options from DB
  const [subcategoryOptions, setSubcategoryOptions] = useState([]);
  const defaultAcquisition = {
    asset_name: '',
    category: '',
    subcategory: '',
    quantity: '',
    supplier: '',
    acquisition_date: '',
    unit_cost: '',
    total_cost: '',
    document_number: '',
 
    remarks: '',
  };
  const sanitizeAcquisition = (a) => ({
    ...defaultAcquisition,
    ...a,
    asset_name: a?.asset_name ?? '',
    category: a?.category ?? '',
    subcategory: a?.subcategory ?? '',
    quantity: a?.quantity === undefined || a?.quantity === null ? '' : a.quantity,
    supplier: a?.supplier ?? '',
    acquisition_date: a?.acquisition_date ?? '',
    unit_cost: a?.unit_cost === undefined || a?.unit_cost === null ? '' : a.unit_cost,
    total_cost: a?.total_cost === undefined || a?.total_cost === null ? '' : a.total_cost,
    document_number: a?.document_number ?? '',
    
    remarks: a?.remarks ?? '',
  });
  const [acquisition, setAcquisition] = useState(sanitizeAcquisition(initialAcquisition));
  const [categoryOptions, setCategoryOptions] = useState([]);
  // For auto PO number
  useEffect(() => {
    if (open) {
      // Fetch unique categories from assets table only
      if (window.electron && window.electron.ipcRenderer) {
        window.electron.ipcRenderer.invoke('get-asset-categories').then((categories) => {
          setCategoryOptions(categories);
        });
        // Fetch max acquisition_number for auto-increment
        window.electron.ipcRenderer.invoke('get-asset-acquisitions').then((acquisitions) => {
          let maxNum = 0;
          acquisitions.forEach(a => {
            const num = parseInt(a.acquisition_number, 10);
            if (!isNaN(num) && num > maxNum) maxNum = num;
          });
          if (!isEdit) {
            setAcquisition(prev => ({ ...sanitizeAcquisition(initialAcquisition), acquisition_number: String(maxNum + 1) }));
          } else {
            let patched = sanitizeAcquisition(initialAcquisition);
            setAcquisition(patched);
          }
        });
      }
    }
  }, [initialAcquisition, open, isEdit]);

  // Update subcategory options when category changes
  useEffect(() => {
    if (!open) return;
    if (window.electron && window.electron.ipcRenderer && acquisition.category) {
      // Fetch unique subcategories for the selected category from assets table
      window.electron.ipcRenderer.invoke('get-category-subcategories', acquisition.category)
        .then((subcategories) => {
          setSubcategoryOptions(subcategories);
        });
    } else {
      setSubcategoryOptions([]);
    }
  }, [acquisition.category, open]);

  if (!open) return null;

  const handleChange = (field, value) => {
    let updated = { ...acquisition, [field]: value };
    // Auto-calculate total_cost if quantity or unit_cost changes
    if (field === 'quantity' || field === 'unit_cost') {
      const qty = parseFloat(field === 'quantity' ? value : updated.quantity) || 0;
      const cost = parseFloat(field === 'unit_cost' ? value : updated.unit_cost) || 0;
      updated.total_cost = qty * cost;
    }
    updated = sanitizeAcquisition(updated);
    setAcquisition(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const submitted = {
      ...acquisition,
      quantity: parseInt(acquisition.quantity) || 0,
      unit_cost: parseFloat(acquisition.unit_cost) || 0,
      total_cost: parseFloat(acquisition.total_cost) || 0,
    };
    // Ensure category and subcategory exist in categories table
    if (window.electron && window.electron.ipcRenderer) {
      try {
        // Check if category exists
        const exists = await window.electron.ipcRenderer.invoke('category-exists', submitted.category);
        if (!exists) {
          // Insert new category (with subcategory if present)
          await window.electron.ipcRenderer.invoke('add-category', {
            name: submitted.category,
            subcategory: submitted.subcategory || '',
            description: '',
          });
        } else if (submitted.subcategory) {
          // Optionally, add subcategory to category if not present (if your DB supports this)
          await window.electron.ipcRenderer.invoke('add-subcategory-to-category', {
            category: submitted.category,
            subcategory: submitted.subcategory
          });
        }
      } catch (err) {
        // Handle error (optional: show notification)
      }
    }
    onSubmit(submitted);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{isEdit ? 'Edit Asset Acquisition' : 'Add Asset Acquisition'}</DialogTitle>
      <DialogContent dividers>
        <form className="asset-acquisitions-form" onSubmit={handleSubmit} autoComplete="off">
          <div className="asset-acquisitions-form-group">
            <label>Asset Name</label>
            <input type="text" required value={acquisition.asset_name} onChange={e => handleChange('asset_name', e.target.value)} placeholder="e.g. HP Laptop 14s" />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Category</label>
            <ComboBox
              name="category"
              value={acquisition.category || ''}
              onChange={e => {
                // ComboBox passes event with target.value
                const value = e.target ? e.target.value : e;
                handleChange('category', value);
              }}
              options={categoryOptions}
              getOptionLabel={c => c}
              getOptionValue={c => c}
              placeholder="Select or type category"
            />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Sub-Category</label>
            <ComboBox
              name="subcategory"
              value={acquisition.subcategory || ''}
              onChange={e => {
                const value = e.target ? e.target.value : e;
                handleChange('subcategory', value);
              }}
              options={subcategoryOptions}
              getOptionLabel={s => s}
              getOptionValue={s => s}
              placeholder="Select or type sub-category"
            />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Quantity</label>
            <input type="number" min="1" required value={acquisition.quantity} onChange={e => handleChange('quantity', e.target.value)} />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Supplier / Source</label>
            <input type="text" required value={acquisition.supplier} onChange={e => handleChange('supplier', e.target.value)} placeholder="e.g. Lenovo PH" />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Acquisition Date</label>
            <input type="date" required value={acquisition.acquisition_date} onChange={e => handleChange('acquisition_date', e.target.value)} />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Unit Cost (₱)</label>
            <input type="number" min="0" step="0.01" value={acquisition.unit_cost} onChange={e => handleChange('unit_cost', e.target.value)} />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Total Cost (₱)</label>
            <input type="number" min="0" step="0.01" value={acquisition.total_cost} onChange={e => handleChange('total_cost', e.target.value)} readOnly />
          </div>
          <div className="asset-acquisitions-form-group">
            <label>Document/Receipt Number</label>
            <input type="text" value={acquisition.document_number} onChange={e => handleChange('document_number', e.target.value)} />
          </div>
         
          <div className="asset-acquisitions-form-group">
            <label>Remarks / Notes</label>
            <textarea value={acquisition.remarks} onChange={e => handleChange('remarks', e.target.value)} rows={2} />
          </div>
          <DialogActions>
            <Button onClick={onClose} color="secondary">Cancel</Button>
            <Button type="submit" color="primary" variant="contained">{isEdit ? 'Save' : 'Add'}</Button>
          </DialogActions>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddAssetAcquisitionModal;
