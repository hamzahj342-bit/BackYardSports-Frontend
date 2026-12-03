import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { FaWhatsapp } from 'react-icons/fa';
import websiteSettingsApi from '../services/websiteSettingsApi';
import '../assets/css/WhatsAppFloat.css';

const digitsOnly = (value = '') => String(value || '').replace(/\D/g, '');

/** Local PK mobiles like 0339... → 92339... for wa.me */
const normalizeWhatsAppNumber = (rawNumber) => {
  let phone = digitsOnly(rawNumber);
  if (!phone) return '';
  if (phone.startsWith('00')) phone = phone.slice(2);
  if (phone.length === 11 && phone.startsWith('0')) {
    phone = `92${phone.slice(1)}`;
  }
  return phone;
};

const buildWaLink = (rawNumber) => {
  const phone = normalizeWhatsAppNumber(rawNumber);
  if (phone.length < 10) return null;
  const text = encodeURIComponent('Hi! I have a question about BackYardSports.');
  return `https://wa.me/${phone}?text=${text}`;
};

const pickNumberFromSettings = (grouped) => {
  if (!grouped || typeof grouped !== 'object') return '';

  const contactRows = Array.isArray(grouped.contact) ? grouped.contact : [];
  const byKey = Object.fromEntries(
    contactRows
      .filter((row) => row && row.key)
      .map((row) => [row.key, row.value])
  );

  if (byKey.contact_whatsapp) return byKey.contact_whatsapp;
  if (byKey.contact_phone) return byKey.contact_phone;

  // Fallback: scan every category for whatsapp/phone keys
  for (const rows of Object.values(grouped)) {
    if (!Array.isArray(rows)) continue;
    const wa = rows.find((r) => r?.key === 'contact_whatsapp' && r?.value);
    if (wa?.value) return wa.value;
  }
  for (const rows of Object.values(grouped)) {
    if (!Array.isArray(rows)) continue;
    const phone = rows.find((r) => r?.key === 'contact_phone' && r?.value);
    if (phone?.value) return phone.value;
  }
  return '';
};

const WhatsAppFloat = () => {
  const location = useLocation();
  const [href, setHref] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const envNumber = import.meta.env.VITE_WHATSAPP_NUMBER || '';
      try {
        const response = await websiteSettingsApi.getWebsiteSettings();
        const grouped = response?.data || response || {};
        const number = pickNumberFromSettings(grouped) || envNumber;
        if (!cancelled) setHref(buildWaLink(number));
      } catch (err) {
        console.error('WhatsAppFloat settings load failed:', err);
        if (!cancelled) setHref(buildWaLink(envNumber));
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!href) return null;
  if (location.pathname.startsWith('/admin')) return null;
  if (typeof document === 'undefined') return null;

  return createPortal(
    <a
      href={href}
      className="whatsapp-float"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat on WhatsApp"
    >
      <FaWhatsapp aria-hidden="true" />
      <span className="whatsapp-float-label">Chat</span>
    </a>,
    document.body
  );
};

export default WhatsAppFloat;
