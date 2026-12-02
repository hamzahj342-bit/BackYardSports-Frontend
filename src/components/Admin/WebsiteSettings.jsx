import { useState, useEffect } from 'react';
import { Upload, Image as ImageIcon, Save, RefreshCw, Settings, ShieldCheck, Globe } from 'lucide-react';
import websiteSettingsApi from '../../services/websiteSettingsApi';
import toast from 'react-hot-toast';
import { useLogo } from '../../context/LogoContext';

const WebsiteSettings = () => {
  const { updateLogo } = useLogo();
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [previewImages, setPreviewImages] = useState({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const STOREFRONT_CATEGORIES = ['logo', 'hero', 'about', 'contact', 'social', 'policies', 'general'];
  const HIDDEN_CATEGORIES = new Set(['shipping', 'size_guide']);

  const hasStorefrontSettings = (rawData) =>
    STOREFRONT_CATEGORIES.some(
      (cat) => Array.isArray(rawData?.[cat]) && rawData[cat].length > 0
    );

  // About keys are newer — seed them even when logo/hero already exist.
  const needsAboutSeed = (rawData) =>
    !Array.isArray(rawData?.about) || rawData.about.length === 0;

  const applySettings = (rawData) => {
    const filtered = Object.fromEntries(
      Object.entries(rawData || {}).filter(
        ([category, rows]) =>
          !HIDDEN_CATEGORIES.has(category) &&
          Array.isArray(rows) &&
          rows.length > 0
      )
    );
    setSettings(filtered);
    const previews = {};
    Object.values(filtered)
      .flat()
      .forEach((setting) => {
        if (setting?.type === 'image' && setting?.value) {
          previews[setting.id] = setting.value;
        }
      });
    setPreviewImages(previews);
  };

  const fetchSettings = async (silent = false, allowInit = true) => {
    try {
      setLoading(true);
      const response = await websiteSettingsApi.getWebsiteSettings();
      const rawData =
        response?.success && response?.data && typeof response.data === 'object'
          ? response.data
          : null;

      // Seed logo/hero/about when missing (safe findOrCreate on backend).
      if (rawData && hasStorefrontSettings(rawData) && !needsAboutSeed(rawData)) {
        applySettings(rawData);
      } else if (allowInit) {
        if (!silent) {
          console.warn('WebsiteSettings: storefront/about settings missing, initializing…', response);
        }
        const initResponse = await websiteSettingsApi.initializeSettings();
        if (initResponse?.success) {
          await fetchSettings(silent, false);
        } else {
          applySettings(rawData || {});
        }
      } else {
        applySettings(rawData || {});
      }
    } catch (error) {
      console.error('WebsiteSettings fetchSettings error:', error);
      if (!silent) {
        toast.error('Failed to fetch website settings');
      }
      setSettings({});
      setPreviewImages({});
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (settingId, file) => {
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImages(prev => ({ ...prev, [settingId]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateSetting = async (settingId, value, imageFile = null) => {
    try {
      setSaving(prev => ({ ...prev, [settingId]: true }));
      const response = await websiteSettingsApi.updateWebsiteSetting(settingId, value, imageFile);
      console.log('Update response:', response);

      if (response.success) {
        // Handle logo update separately with error catching
        if (String(settingId).includes('logo')) {
          try {
            updateLogo(response.data.value);
          } catch (logoError) {
            console.error('Logo update error:', logoError);
          }
        }

        // Refresh settings
        try {
          await fetchSettings(true);
        } catch (fetchError) {
          console.error('Fetch settings error after update:', fetchError);
          // Don't show error for fetch fail, data already updated
        }

        toast.success('Setting synchronized successfully');
      } else {
        console.error('Update failed:', response.error);
        toast.error(response.error || 'Update failed');
      }
    } catch (error) {
      console.error('Update error:', error);
      toast.error('Update failed: ' + (error.message || 'Unknown error'));
    } finally {
      setSaving(prev => ({ ...prev, [settingId]: false }));
    }
  };

  const handleTextChange = (settingId, value) => {
    setSettings(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(category => {
        if (Array.isArray(updated[category])) {
          updated[category] = updated[category].map(s => 
            s?.id === settingId ? { ...s, value } : s
          );
        }
      });
      return updated;
    });
  };

  const renderSettingInput = (setting) => {
    const isSaving = saving[setting.id];

    if (setting.type === 'image') {
      return (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex align-items-center gap-4 p-3 bg-white rounded border">
            <div className="position-relative shadow-sm border rounded overflow-hidden" style={{ width: '80px', height: '80px', backgroundColor: '#f8fafc' }}>
              {previewImages[setting.id] ? (
                <img src={previewImages[setting.id]} alt="Preview" className="w-100 h-100" style={{ objectFit: 'contain' }} />
              ) : (
                <div className="w-100 h-100 d-flex align-items-center justify-content-center text-muted">
                  <ImageIcon size={20} />
                </div>
              )}
            </div>
            <div className="flex-grow-1">
              <input
                type="file"
                className="form-control form-control-sm border-0 bg-light"
                accept="image/*"
                id={`file-${setting.id}`}
                onChange={(e) => handleImageUpload(setting.id, e.target.files[0])}
                disabled={isSaving}
              />
              <small className="text-muted mt-1 d-block">Recommended: Transparent PNG</small>
            </div>
            <button
              className="btn btn-dark d-flex align-items-center justify-content-center shadow-sm"
              style={{ width: '45px', height: '45px', backgroundColor: '#0f172a' }}
              onClick={() => {
                const file = document.getElementById(`file-${setting.id}`).files[0];
                handleUpdateSetting(setting.id, setting.value, file);
              }}
              disabled={isSaving}
            >
              {isSaving ? <RefreshCw size={18} className="spinner-border spinner-border-sm border-0" /> : <Save size={18} />}
            </button>
          </div>
        </div>
      );
    }

    if (setting.type === 'textarea') {
      return (
        <div className="d-flex flex-column gap-2">
          <textarea
            className="form-control bg-white shadow-sm"
            rows={4}
            value={setting.value || ''}
            onChange={(e) => handleTextChange(setting.id, e.target.value)}
            disabled={isSaving}
            placeholder={`Enter ${setting.description}`}
          />
          <button
            type="button"
            className="btn btn-dark align-self-end d-flex align-items-center gap-2"
            style={{ backgroundColor: '#0f172a' }}
            onClick={() => handleUpdateSetting(setting.id, setting.value)}
            disabled={isSaving}
          >
            {isSaving ? <RefreshCw size={16} className="spinner-border spinner-border-sm border-0" /> : <Save size={16} />}
            Save
          </button>
        </div>
      );
    }

    return (
      <div className="input-group shadow-sm">
        <input
          type="text"
          className="form-control border-end-0 bg-white"
          value={setting.value || ''}
          onChange={(e) => handleTextChange(setting.id, e.target.value)}
          disabled={isSaving}
          placeholder={`Enter ${setting.description}`}
        />
        <button
          className="btn btn-outline-secondary bg-white border-start-0 text-primary"
          onClick={() => handleUpdateSetting(setting.id, setting.value)}
          disabled={isSaving}
        >
          {isSaving ? <RefreshCw size={16} className="spinner-border spinner-border-sm border-0" /> : <Save size={16} />}
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary mb-3" style={{ color: '#0ea5e9' }}></div>
        <span className="text-muted fw-medium">Syncing System Data...</span>
      </div>
    );
  }

  return (
    <div className="website-settings animate__animated animate__fadeIn">
      {/* Header Section */}
      <div className="sm-card d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <div>
          <h4 className="fw-bold mb-1 text-dark d-flex align-items-center gap-2" style={{ fontSize: '1.05rem' }}>
            <Settings size={20} /> Website settings
          </h4>
          <p className="sm-muted small mb-0">Manage storefront settings and brand identity</p>
        </div>
        <button type="button" className="sm-btn-outline" onClick={fetchSettings}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="row g-4">
        {Object.entries(settings).map(([category, categorySettings]) => (
          <div key={category} className="col-12">
            <div className="card border-0 overflow-hidden" style={{ borderRadius: '12px', border: '1px solid #e5e0d8' }}>
              <div className="card-header bg-white py-3" style={{ borderBottom: '1px solid #e5e0d8' }}>
                <h6 className="mb-0 fw-bold text-dark d-flex align-items-center gap-2">
                  <Globe size={18} /> {category}
                </h6>
              </div>
              <div className="card-body bg-white p-4">
                <div className="row g-4">
                  {Array.isArray(categorySettings)
                    ? categorySettings.map((setting) => (
                        <div
                          key={setting?.id || `${category}-${setting?.key || 'row'}`}
                          className={setting?.type === 'textarea' || category === 'about' ? 'col-12' : 'col-lg-6'}
                        >
                          <div className="setting-box p-3 rounded-3 border bg-light bg-opacity-10">
                            <div className="d-flex justify-content-between align-items-start mb-3">
                              <div>
                                <label className="form-label fw-bold text-dark mb-0">{setting?.description || 'Unnamed setting'}</label>
                                <code className="d-block small text-primary" style={{ fontSize: '0.7rem' }}>
                                  CONFIG_KEY: {setting?.key || 'unknown'}
                                </code>
                              </div>
                            </div>
                            {setting ? renderSettingInput(setting) : null}
                          </div>
                        </div>
                      ))
                    : null}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer Info */}
      <div className="mt-4 p-3 sm-card small sm-muted d-flex align-items-center gap-2">
        <ShieldCheck size={14} />
        <span>Changes apply to the live storefront.</span>
      </div>
    </div>
  );
};

export default WebsiteSettings;