import { useState, useEffect, useCallback } from 'react';
import GlassCard from '../../../components/common/GlassCard';
import PageBar, { RefreshButton } from '../../../components/common/PageBar';
import Button from '../../../components/common/Button';
import Table from '../../../components/common/Table';
import Modal from '../../../components/common/Modal';
import ImageUpload from '../../../components/common/ImageUpload';
import { Package, Plus, Search, Filter, Edit3, Trash2, Star, Eye } from '../../../components/icons';
import { productApi } from '../../../services/productApi';
import { uploadApi } from '../../../services/uploadApi';
import { categoryApi } from '../../../services/categoryApi';
import { resolveImageUrl } from '../../../utils/imageUrl';
import storefrontApi from '../../../services/storefrontApi';

// Storefront (customer-facing catalogue) helpers
const PHOTO_KINDS = [
  { value: 'Product', label: 'Product' },
  { value: 'InRoom', label: 'In room' },
  { value: 'Material', label: 'Material' },
  { value: 'Detail', label: 'Detail' },
];
const imageKey = (img) => String(img?.id ?? img?.url ?? img);
const specsToText = (specs) => (Array.isArray(specs) ? specs.map((s) => `${s.label}: ${s.value}`).join('\n') : '');
const textToSpecs = (text) =>
  text
    .split('\n')
    .map((line) => line.split(':'))
    .filter((parts) => parts.length >= 2 && parts[0].trim() && parts.slice(1).join(':').trim())
    .map((parts) => ({ label: parts[0].trim(), value: parts.slice(1).join(':').trim() }));


const emptyForm = {
  name: '',
  categoryId: '1',
  color: '',
  stockQuantity: '0',
  price: '',
  description: '',
  featured: false,
  images: [],
  // Storefront fields
  collectionId: '',
  slug: '',
  shortDescription: '',
  material: '',
  dimensions: '',
  finishes: [],
  sizeOptions: '',
  specsText: '',
  materialsCare: '',
  isMadeToOrder: false,
  leadTimeWeeks: '',
  isPublished: true,
  photoKinds: {},
};

// Same input styling as the rest of this form
const inputClass = 'w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50';

const ProductsManagementPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formLoading, setFormLoading] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const fetchProducts = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [productsData, categoriesData] = await Promise.all([
        productApi.getProducts(),
        categoryApi.getCategories()
      ]);
      setProducts(Array.isArray(productsData) ? productsData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);

      // If we don't have an initial category selected and we fetched some, pick the first
      setFormData(prev => {
        if (prev.categoryId === '1' && categoriesData.length > 0) {
          return { ...prev, categoryId: String(categoriesData[0].id) };
        }
        return prev;
      });
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    storefrontApi.getCollections().then(setCollections).catch(() => setCollections([]));
  }, []);

  const handleOpenAddModal = () => {
    setCurrentProduct(null);
    setFormData(emptyForm);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setCurrentProduct(product);
    setFormData({
      name: product.name || '',
      categoryId: String(product.categoryId || '1'),
      color: product.color || '',
      stockQuantity: String(product.stockQuantity ?? ''),
      price: String(product.price ?? ''),
      description: product.description || '',
      featured: product.featured === true,
      images: product.photos || [],
      collectionId: product.collectionId ? String(product.collectionId) : '',
      slug: product.slug || '',
      shortDescription: product.shortDescription || '',
      material: product.material || '',
      dimensions: product.dimensions || '',
      finishes: Array.isArray(product.finishes) ? product.finishes : [],
      sizeOptions: Array.isArray(product.sizeOptions) ? product.sizeOptions.join(', ') : '',
      specsText: specsToText(product.specs),
      materialsCare: product.materialsCare || '',
      isMadeToOrder: product.isMadeToOrder === true,
      leadTimeWeeks: product.leadTimeWeeks != null ? String(product.leadTimeWeeks) : '',
      isPublished: product.isPublished !== false,
      photoKinds: Object.fromEntries((product.photos || []).map((p) => [imageKey(p), p.kind || 'Product'])),
    });
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (product) => {
    setCurrentProduct(product);
    setIsDeleteModalOpen(true);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleImagesChange = (images) => {
    setFormData(prev => ({
      ...prev,
      images: images
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      // Validate required fields
      if (!formData.name || !formData.name.trim()) {
        alert('Product name is required');
        setFormLoading(false);
        return;
      }

      if (!formData.color || !formData.color.trim()) {
        alert('Color is required');
        setFormLoading(false);
        return;
      }

      const productData = {
        name: formData.name.trim(),
        categoryId: parseInt(formData.categoryId),
        color: formData.color.trim(),
        stockQuantity: parseInt(formData.stockQuantity) || 0,
        featured: formData.featured || false,
      };

      // Add optional fields only if they have values
      if (formData.price && formData.price.trim() !== '') {
        const priceValue = parseFloat(formData.price);
        if (priceValue > 0) {
          productData.price = priceValue;
        }
      }

      if (formData.description && formData.description.trim() !== '') {
        productData.description = formData.description.trim();
      }

      // Storefront fields
      Object.assign(productData, {
        collectionId: formData.collectionId ? parseInt(formData.collectionId) : null,
        shortDescription: formData.shortDescription.trim(),
        material: formData.material.trim(),
        dimensions: formData.dimensions.trim(),
        finishes: formData.finishes.filter((f) => f.name.trim()).map((f) => ({ name: f.name.trim(), hex: f.hex })),
        sizeOptions: formData.sizeOptions.split(',').map((s) => s.trim()).filter(Boolean),
        specs: textToSpecs(formData.specsText),
        materialsCare: formData.materialsCare.trim(),
        isMadeToOrder: formData.isMadeToOrder,
        leadTimeWeeks: formData.leadTimeWeeks === '' ? null : parseInt(formData.leadTimeWeeks),
        isPublished: formData.isPublished,
      });
      if (formData.slug.trim()) productData.slug = formData.slug.trim().toLowerCase();

      // 1. Separate existing image URLs from new file uploads
      // ImageUpload stores items as { id, url: base64, file: File, name } for new images
      // and { id, url: "http://...", ... } for existing images (no .file property)
      const existingImages = formData.images.filter(img => !img.file);
      const existingUrls = existingImages.map(img => typeof img === 'string' ? img : img.url);

      const newImageItems = formData.images.filter(img => img.file instanceof File);
      const newFiles = newImageItems.map(img => img.file);

      // 2. Upload new files if any exist
      let newUrls = [];
      if (newFiles.length > 0) {
        console.log('Uploading new images...', newFiles);
        const uploadResponse = await uploadApi.uploadImages(newFiles);
        if (uploadResponse.urls) {
          newUrls = uploadResponse.urls;
        }
      }

      // 3. Combine URLs with their storefront role (Product / In room / Material / Detail)
      const kindOf = (img) => formData.photoKinds[imageKey(img)] || 'Product';
      productData.photos = [
        ...existingImages.map((img, i) => ({ url: existingUrls[i], kind: kindOf(img) })),
        ...newUrls.map((url, i) => ({ url, kind: kindOf(newImageItems[i]) })),
      ].map((p, i) => ({ ...p, sortOrder: i }));

      console.log('Sending product data:', productData);

      let response;
      if (currentProduct) {
        response = await productApi.updateProduct(currentProduct.id, productData);
      } else {
        response = await productApi.createProduct(productData);
      }

      console.log('Product saved successfully:', response);
      setIsModalOpen(false);
      fetchProducts(true);
    } catch (error) {
      console.error('Error saving product:', error);

      // Show detailed error message
      let errorMessage = 'Failed to save product.';
      if (error.message) {
        errorMessage = error.message;
      }

      alert(errorMessage);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    setFormLoading(true);
    try {
      await productApi.deleteProduct(currentProduct.id);
      setIsDeleteModalOpen(false);
      fetchProducts(true);
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    } finally {
      setFormLoading(false);
    }
  };

  const getCategoryLabel = (product) => {
    if (product.category?.name) return product.category.name;
    const cat = categories.find(c => c.id === product.categoryId);
    return cat?.name || '—';
  };

  const filteredProducts = products.filter(product => {
    const catLabel = getCategoryLabel(product);
    const matchesSearch =
      (product.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || catLabel === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const columns = [
    {
      header: 'Product',
      accessor: 'name',
      render: (value, product) => {
        const hasImages = product.photos && product.photos.length > 0;
        const imageUrl = hasImages ? resolveImageUrl(product.photos[0].url) : null;

        return (
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center overflow-hidden">
              {imageUrl ? (
                <img src={imageUrl} alt={value} className="w-full h-full object-cover" />
              ) : (
                <Package className="w-[18px] h-[18px] text-brand-600" />
              )}
            </div>
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                {value}
                {product.featured && <Star className="w-4 h-4 text-brand-600 fill-brand-600" />}
              </div>
              <div className="text-xs text-slate-500">{getCategoryLabel(product)}</div>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Price',
      accessor: 'price',
      render: (price) => (
        <span className="font-bold text-slate-700 dark:text-slate-300">
          {price ? `ETB ${Number(price).toLocaleString()}` : 'N/A'}
        </span>
      )
    },
    {
      header: 'Stock',
      accessor: 'stockQuantity',
      render: (qty) => {
        const numQty = Number(qty ?? 0);
        return (
          <span className={`font-bold ${numQty === 0 ? 'text-red-500' : 'text-slate-700 dark:text-slate-300'}`}>
            {numQty}
          </span>
        );
      }
    },
    {
      header: 'Status',
      accessor: 'featured',
      render: (featured, product) => (
        <div className="flex flex-col gap-1">
          {featured && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-300 w-fit">
              Featured
            </span>
          )}
          {product.isMadeToOrder ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-300 w-fit">
              Made to order
            </span>
          ) : product.stockQuantity === 0 && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 w-fit">
              Out of Stock
            </span>
          )}
          {product.isPublished === false && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300 w-fit">
              Hidden
            </span>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: 'id',
      render: (_, product) => (
        <div className="flex items-center gap-2">
          <button onClick={() => handleOpenEditModal(product)} className="p-2 text-slate-400 hover:text-brand-600 transition-colors">
            <Edit3 className="w-4 h-4" />
          </button>
          <button onClick={() => handleOpenDeleteModal(product)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageBar
        actions={
          <>
            <RefreshButton onClick={() => fetchProducts(true)} label="Refresh products" />
            <Button variant="primary" onClick={handleOpenAddModal} className="flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add product
            </Button>
          </>
        }
      />

      {/* Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <GlassCard className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 bg-brand-100 dark:bg-brand-900/30 rounded-lg flex items-center justify-center">
            <Package className="w-[18px] h-[18px] text-brand-600" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{products.length}</div>
            <div className="text-xs text-slate-500">Total Products</div>
          </div>
        </GlassCard>
        <GlassCard className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 bg-brand-100 dark:bg-brand-900/30 rounded-lg flex items-center justify-center">
            <Star className="w-[18px] h-[18px] text-brand-600" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{products.filter(p => p.featured).length}</div>
            <div className="text-xs text-slate-500">Featured</div>
          </div>
        </GlassCard>
        <GlassCard className="p-4 flex items-center gap-3">
          <div className="w-9 h-9 shrink-0 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
            <Eye className="w-[18px] h-[18px] text-red-600" />
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100">{products.filter(p => p.stockQuantity === 0).length}</div>
            <div className="text-xs text-slate-500">Out of Stock</div>
          </div>
        </GlassCard>
      </div>

      {/* Table */}
      <GlassCard className="p-4">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 min-w-[200px]">
            <Filter className="w-5 h-5 text-slate-400" />
            <select
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-500 mx-auto"></div>
            <p className="text-slate-500 mt-4 font-bold uppercase tracking-widest">Loading Products...</p>
          </div>
        ) : (
          <Table columns={columns} data={filteredProducts} pagination={true} pageSize={10} />
        )}
      </GlassCard>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentProduct ? 'Update Product' : 'Add New Product'}
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Product Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              name="name"
              type="text"
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="e.g. Custom Dining Table"
            />
          </div>

          {/* Category & Color */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Category</label>
              <select
                name="categoryId"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
                value={formData.categoryId}
                onChange={handleInputChange}
              >
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Color <span className="text-red-500">*</span>
              </label>
              <input
                required
                name="color"
                type="text"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
                value={formData.color}
                onChange={handleInputChange}
                placeholder="e.g. Natural Oak"
              />
            </div>
          </div>

          {/* Price & Stock */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Price (ETB)</label>
              <input
                name="price"
                type="number"
                step="0.01"
                min="0"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
                value={formData.price}
                onChange={handleInputChange}
                placeholder="15000.00"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Stock Quantity <span className="text-red-500">*</span>
              </label>
              <input
                required
                name="stockQuantity"
                type="number"
                min="0"
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
                value={formData.stockQuantity}
                onChange={handleInputChange}
                placeholder="0"
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
            <textarea
              name="description"
              rows="3"
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Detailed product description..."
            />
          </div>

          {/* Featured toggle */}
          <div className="flex items-center gap-3 py-1">
            <input
              id="featured"
              name="featured"
              type="checkbox"
              className="w-4 h-4 accent-brand-600 rounded"
              checked={formData.featured}
              onChange={handleInputChange}
            />
            <label htmlFor="featured" className="text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              Mark as Featured Product
            </label>
          </div>


          {/* ── Storefront details (shown to customers on the website) ── */}
          <fieldset className="space-y-4 border-t border-slate-200 dark:border-slate-700 pt-4">
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Storefront details</legend>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Collection (room)</label>
                <select name="collectionId" className={inputClass} value={formData.collectionId} onChange={handleInputChange}>
                  <option value="">— None —</option>
                  {collections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">URL slug</label>
                <input name="slug" type="text" className={inputClass} value={formData.slug} onChange={handleInputChange} placeholder="auto from name" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Short description</label>
              <input name="shortDescription" type="text" maxLength={300} className={inputClass} value={formData.shortDescription} onChange={handleInputChange} placeholder="One or two lines shown under the product name" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Material</label>
                <input name="material" type="text" className={inputClass} value={formData.material} onChange={handleInputChange} placeholder="e.g. Walnut" />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Dimensions</label>
                <input name="dimensions" type="text" className={inputClass} value={formData.dimensions} onChange={handleInputChange} placeholder="W 180 × D 85 × H 80 cm" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Finishes</label>
              {formData.finishes.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label={`Colour for finish ${i + 1}`}
                    className="h-10 w-12 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent"
                    value={f.hex}
                    onChange={(e) => setFormData((prev) => ({ ...prev, finishes: prev.finishes.map((x, j) => (j === i ? { ...x, hex: e.target.value.toUpperCase() } : x)) }))}
                  />
                  <input
                    type="text"
                    aria-label={`Name for finish ${i + 1}`}
                    className={inputClass}
                    value={f.name}
                    placeholder="e.g. Natural oak"
                    onChange={(e) => setFormData((prev) => ({ ...prev, finishes: prev.finishes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) }))}
                  />
                  <button type="button" className="p-2 text-slate-400 hover:text-red-500" aria-label="Remove finish"
                    onClick={() => setFormData((prev) => ({ ...prev, finishes: prev.finishes.filter((_, j) => j !== i) }))}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" className="text-sm font-medium text-brand-600 dark:text-brand-400"
                onClick={() => setFormData((prev) => ({ ...prev, finishes: [...prev.finishes, { name: '', hex: '#C5A37A' }] }))}>
                + Add finish
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Size options</label>
              <input name="sizeOptions" type="text" className={inputClass} value={formData.sizeOptions} onChange={handleInputChange} placeholder="160 × 200 cm, 180 × 200 cm (comma separated)" />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Specifications</label>
              <textarea name="specsText" rows="3" className={inputClass} value={formData.specsText} onChange={handleInputChange} placeholder={'One per line, e.g.\nFrame: Solid timber\nUpholstery: Textured fabric'} />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Materials & care</label>
              <textarea name="materialsCare" rows="2" className={inputClass} value={formData.materialsCare} onChange={handleInputChange} placeholder="How to look after this piece" />
            </div>

            <div className="grid grid-cols-2 gap-4 items-end">
              <label className="flex items-center gap-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input name="isMadeToOrder" type="checkbox" className="w-4 h-4 accent-brand-600 rounded" checked={formData.isMadeToOrder} onChange={handleInputChange} />
                Made to order (50% deposit)
              </label>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Lead time (weeks)</label>
                <input name="leadTimeWeeks" type="number" min="0" max="52" className={inputClass} value={formData.leadTimeWeeks} onChange={handleInputChange} placeholder="e.g. 4" />
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <input name="isPublished" type="checkbox" className="w-4 h-4 accent-brand-600 rounded" checked={formData.isPublished} onChange={handleInputChange} />
              Show on the website
            </label>
          </fieldset>

          {/* Image Upload */}
          <ImageUpload
            images={formData.images}
            onChange={handleImagesChange}
            maxImages={5}
            label="Product Images"
          />

          {/* Photo roles drive the product page gallery thumbnails */}
          {formData.images.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Photo roles on the website</p>
              {formData.images.map((img, i) => (
                <div key={imageKey(img)} className="flex items-center gap-3">
                  <img src={img.file ? img.url : resolveImageUrl(img.url || img)} alt="" className="w-10 h-10 rounded-lg object-cover bg-slate-100" />
                  <span className="text-sm text-slate-500 dark:text-slate-400 w-14">#{i + 1}</span>
                  <select
                    aria-label={`Role for photo ${i + 1}`}
                    className={inputClass}
                    value={formData.photoKinds[imageKey(img)] || 'Product'}
                    onChange={(e) => setFormData((prev) => ({ ...prev, photoKinds: { ...prev.photoKinds, [imageKey(img)]: e.target.value } }))}
                  >
                    {PHOTO_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={formLoading}>
              {formLoading ? 'Saving...' : currentProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Delete Product"
      >
        <div className="pt-4 space-y-4">
          <p className="text-slate-600 dark:text-slate-400">
            Are you sure you want to delete <strong>{currentProduct?.name}</strong>? This will remove it from the public catalog.
          </p>
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setIsDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              className="flex-1 bg-red-500 hover:bg-red-600 border-red-500 shadow-sm shadow-red-500/20"
              onClick={handleDelete}
              disabled={formLoading}
            >
              {formLoading ? 'Deleting...' : 'Delete Product'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductsManagementPage;
