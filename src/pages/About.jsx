import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import TopBar from '../components/TopBar';
import ThemeFooter from '../components/ThemeFooter';
import SideDrawer from '../components/SideDrawer';
import websiteSettingsApi from '../services/websiteSettingsApi';
import { setPageSeo, SITE_NAME } from '../utils/seo';
import '../assets/css/About.css';

const DEFAULTS = {
  about_brand_name: 'BackYardSports',
  about_intro:
    'BackYardSports is a US shop for outdoor gear and backyard essentials — built for play, weekends, and everyday outdoor living. Secure checkout and shipping across the United States.',
  about_glance_1: 'Curated outdoor and backyard products for families and weekend athletes.',
  about_glance_2: 'Trusted by buyers who want quality gear without the hassle.',
  about_glance_3: 'Focused on durable essentials for backyard sports and outdoor days.',
  about_glance_4: 'Based in the USA, with secure checkout and dependable fulfillment.',
  about_story_p1:
    'BackYardSports started with a simple idea: make it easy to find solid outdoor gear for the yard, the driveway, and weekends outside.',
  about_story_p2:
    'Today we focus on practical products, clear product details, and a checkout experience built for US shoppers.',
  about_different_1: 'Quality first — products chosen for real outdoor use.',
  about_different_2: 'Straightforward shopping — clear details and sizing where it matters.',
  about_different_3: 'Fair pricing — solid gear without unnecessary markup.',
  about_different_4: 'Customer-first support — help when you need it before and after you order.',
  about_vision:
    'To be the go-to US destination for backyard sports and outdoor essentials — simple, dependable, and fun.',
  about_promise:
    'Every BackYardSports order is backed by careful fulfillment, secure checkout, and support you can reach.',
};

const pick = (map, key) => {
  const v = map[key];
  if (typeof v === 'string' && v.trim()) return v.trim();
  return DEFAULTS[key];
};

const About = () => {
  const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState(DEFAULTS);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await websiteSettingsApi.getWebsiteSettings();
        const aboutRows = response?.data?.about;
        if (Array.isArray(aboutRows) && aboutRows.length > 0) {
          const map = Object.fromEntries(
            aboutRows.filter((r) => r?.key).map((r) => [r.key, r.value ?? ''])
          );
          if (!cancelled) {
            setValues((prev) => ({ ...prev, ...map }));
          }
        }
      } catch (err) {
        console.warn('About page: using defaults', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const content = useMemo(
    () => ({
      brand: pick(values, 'about_brand_name'),
      intro: pick(values, 'about_intro'),
      glance: [
        pick(values, 'about_glance_1'),
        pick(values, 'about_glance_2'),
        pick(values, 'about_glance_3'),
        pick(values, 'about_glance_4'),
      ].filter(Boolean),
      story1: pick(values, 'about_story_p1'),
      story2: pick(values, 'about_story_p2'),
      different: [
        pick(values, 'about_different_1'),
        pick(values, 'about_different_2'),
        pick(values, 'about_different_3'),
        pick(values, 'about_different_4'),
      ].filter(Boolean),
      vision: pick(values, 'about_vision'),
      promise: pick(values, 'about_promise'),
    }),
    [values]
  );

  useEffect(() => {
    setPageSeo({
      title: `About ${content.brand || SITE_NAME}`,
      description: content.intro,
      path: '/about',
    });
  }, [content.brand, content.intro]);

  return (
    <div className="about-page">
      <header className="modern-header" style={{ width: '100%' }}>
        <div className="container-fluid px-0">
          <TopBar onMenuToggle={() => setSideDrawerOpen(true)} />
          <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />
        </div>
      </header>

      <section className="about-hero">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="row align-items-center g-4"
          >
            <div className="col-lg-7">
              <p className="about-eyebrow">
                <Info size={14} /> Our brand
              </p>
              <h1 className="about-title">
                About <span>{content.brand}</span>
              </h1>
              <p className="about-lead">{loading ? 'Loading…' : content.intro}</p>
            </div>
            <div className="col-lg-5">
              <div className="about-glance-card">
                <h5>At a Glance</h5>
                <ul>
                  {content.glance.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="about-section about-section-alt">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-7">
              <h3>Our Story</h3>
              <p>{content.story1}</p>
              <p>{content.story2}</p>
            </div>
            <div className="col-lg-5">
              <div className="about-diff-card">
                <h4>What Makes Us Different?</h4>
                <ul>
                  {content.different.map((line) => (
                    <li key={line}>• {line}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="about-vision-wrap">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-6">
              <h3 className="about-vision-title">Our Vision</h3>
              <p>{content.vision}</p>
            </div>
            <div className="col-md-6">
              <h3 className="about-promise-title">Our Promise</h3>
              <p>{content.promise}</p>
            </div>
          </div>
        </div>
      </section>

      <ThemeFooter />
    </div>
  );
};

export default About;
