import { useState, type FormEvent } from 'react';
import { Building2, Minus, Package, Plus } from 'lucide-react';
import { useAdminContext } from '../../components/admin/AdminLayout';

export function InventorySuppliersSection() {
  const { overview, refresh } = useAdminContext();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newItemName, setNewItemName] = useState('');
  const [newCategory, setNewCategory] = useState('water');
  const [newQty, setNewQty] = useState(100);
  const [newUnit, setNewUnit] = useState('kits');
  const [newWarehouse, setNewWarehouse] = useState('Central Depot A');

  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierLoc, setNewSupplierLoc] = useState('');
  const [newLeadHours, setNewLeadHours] = useState(4);
  const [newSupplierCat, setNewSupplierCat] = useState('food, water');

  const adjustInventory = async (id: number, nextQty: number) => {
    setBusyId(`inv-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/inventory/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ quantityAvailable: Math.max(0, nextQty) }),
      });
      if (!res.ok) throw new Error('Inventory update failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inventory error.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddInventory = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          itemName: newItemName,
          category: newCategory,
          quantityAvailable: Number(newQty),
          unit: newUnit,
          warehouseLocation: newWarehouse,
        }),
      });
      if (!res.ok) throw new Error('Failed to add inventory item.');
      setNewItemName('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create item.');
    }
  };

  const toggleSupplierStatus = async (id: number, current: 'active' | 'standby') => {
    setBusyId(`sup-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/suppliers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: current === 'active' ? 'standby' : 'active' }),
      });
      if (!res.ok) throw new Error('Supplier update failed.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Supplier error.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSupplier = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const categories = newSupplierCat
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      const res = await fetch('/api/admin/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: newSupplierName,
          categories: categories.length ? categories : ['general'],
          location: newSupplierLoc,
          leadTimeHours: Number(newLeadHours),
          status: 'active',
        }),
      });
      if (!res.ok) throw new Error('Failed to add supplier.');
      setNewSupplierName('');
      setNewSupplierLoc('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add supplier.');
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-900 text-sm">
          {error}
        </div>
      )}

      {/* Warehouse Inventory */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-base text-[#0B1628] flex items-center gap-2">
            <Package className="w-5 h-5 text-sky-600" />
            <span>Warehouse Inventory</span>
          </h2>
          <span className="text-xs text-slate-500">{overview.inventory.length} stock lines</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 pr-4">Item</th>
                <th className="py-2.5 pr-4">Category</th>
                <th className="py-2.5 pr-4">Warehouse</th>
                <th className="py-2.5 pr-4">Available Stock</th>
                <th className="py-2.5 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {overview.inventory.map((item) => {
                const lowStock = item.quantity_available < 150;
                return (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      {item.item_name}
                      {item.is_simulated === 1 && (
                        <span className="ml-2 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          Simulated
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-600">{item.category}</td>
                    <td className="py-3 pr-4 text-slate-600">{item.warehouse_location}</td>
                    <td className="py-3 pr-4 font-mono font-bold">
                      <span className={lowStock ? 'text-red-600' : 'text-slate-900'}>
                        {item.quantity_available} {item.unit}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busyId === `inv-${item.id}`}
                          onClick={() => void adjustInventory(item.id, item.quantity_available - 50)}
                          className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 cursor-pointer"
                          title="Remove 50"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `inv-${item.id}`}
                          onClick={() => void adjustInventory(item.id, item.quantity_available + 50)}
                          className="p-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 cursor-pointer"
                          title="Add 50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Add New Stock Item */}
        <form onSubmit={(e) => void handleAddInventory(e)} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-7 gap-2.5">
          <input
            type="text"
            required
            placeholder="New item name"
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm bg-white"
          >
            <option value="water">Water</option>
            <option value="food">Food</option>
            <option value="medical">Medical</option>
            <option value="clothing">Clothing</option>
            <option value="shelter">Shelter</option>
          </select>
          <input
            type="number"
            min={0}
            required
            value={newQty}
            onChange={(e) => setNewQty(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="Unit"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="Warehouse location"
            value={newWarehouse}
            onChange={(e) => setNewWarehouse(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#0B1628] hover:bg-slate-800 text-white font-bold text-xs px-3 py-2 cursor-pointer"
          >
            + Add Stock
          </button>
        </form>
      </section>

      {/* Supplier Availability */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h2 className="font-bold text-base text-[#0B1628] flex items-center gap-2">
          <Building2 className="w-5 h-5 text-sky-600" />
          <span>Emergency Suppliers & Lead Times</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {overview.suppliers.map((sup) => (
            <div key={sup.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="font-bold text-sm text-[#0B1628]">{sup.name}</div>
                <button
                  type="button"
                  disabled={busyId === `sup-${sup.id}`}
                  onClick={() => void toggleSupplierStatus(sup.id, sup.status)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase cursor-pointer ${
                    sup.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {sup.status}
                </button>
              </div>
              <div className="text-xs text-slate-600">{sup.location}</div>
              <div className="text-xs text-slate-700">
                Categories: <strong>{sup.categories.join(', ')}</strong> • Est. Lead: <strong>{sup.lead_time_hours}h</strong>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={(e) => void handleAddSupplier(e)} className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-6 gap-2.5">
          <input
            type="text"
            required
            placeholder="Supplier name"
            value={newSupplierName}
            onChange={(e) => setNewSupplierName(e.target.value)}
            className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="Location"
            value={newSupplierLoc}
            onChange={(e) => setNewSupplierLoc(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="text"
            required
            placeholder="food, water"
            value={newSupplierCat}
            onChange={(e) => setNewSupplierCat(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <input
            type="number"
            min={1}
            max={240}
            required
            placeholder="Lead hrs"
            value={newLeadHours}
            onChange={(e) => setNewLeadHours(Number(e.target.value))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-[#0B1628] hover:bg-slate-800 text-white font-bold text-xs px-3 py-2 cursor-pointer"
          >
            + Add Supplier
          </button>
        </form>
      </section>
    </div>
  );
}
