import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FaSearch, FaShoppingCart, FaTruck, FaShieldAlt, 
    FaHeadset, FaArrowRight, FaStar, FaChevronLeft, FaChevronRight 
} from 'react-icons/fa';
import { themeApi } from '../services/themeApi';
import websiteSettingsApi from '../services/websiteSettingsApi';
import toast from 'react-hot-toast';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SideDrawer from '../components/SideDrawer';
import TopBar from '../components/TopBar'; 
import ThemeFooter from '../components/ThemeFooter';
import { productPath, setPageSeo, injectJsonLd, removeJsonLd, SITE_NAME, SITE_URL, SITE_TAGLINE } from '../utils/seo';
import { discountPercent, effectivePrice, formatMoney, hasDiscount } from '../utils/pricing';

import '../assets/css/ThemeHome.css';

const DESKTOP_MIN = 992;
const DESKTOP_VISIBLE = 3;
const MOBILE_HOME_LIMIT = 4;

const useIsDesktop = () => {
    const [isDesktop, setIsDesktop] = useState(
        () => typeof window !== 'undefined' && window.innerWidth >= DESKTOP_MIN
    );

    useEffect(() => {
        const onResize = () => setIsDesktop(window.innerWidth >= DESKTOP_MIN);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);

    return isDesktop;
};

const HomeProductCard = ({ product, onAddToCart, onOpenProduct }) => (
    <div
        className="item-card"
        role="link"
        tabIndex={0}
        onClick={() => onOpenProduct(product)}
        onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenProduct(product);
            }
        }}
    >
        <div className="item-thumb">
            <img
                src={product.images?.[0] || product.image_url || '/src/assets/images/tshirt-img.png'}
                alt={product.name}
            />
            {hasDiscount(product) && (
                <div className="discount-badge-image">
                    -{discountPercent(product)}%
                </div>
            )}
            <div className="item-overlay">
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                    className="circle-btn"
                >
                    <FaShoppingCart />
                </button>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onOpenProduct(product); }}
                    className="circle-btn"
                >
                    <FaSearch />
                </button>
            </div>
        </div>
        <div className="item-details">
            <h3 className="item-name">{product.name}</h3>
            <div className="item-pricing">
                {hasDiscount(product) ? (
                    <>
                        <span className="price-original">{formatMoney(product.price)}</span>
                        <span className="price-now">{formatMoney(product.discount_price)}</span>
                    </>
                ) : (
                    <span className="price-now">{formatMoney(product.price)}</span>
                )}
            </div>
            <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onAddToCart(product); }}
                className="card-buy-btn"
            >
                Add to Cart
            </button>
        </div>
    </div>
);

const CategoryProducts = ({ products = [], onAddToCart, onOpenProduct }) => {
    const isDesktop = useIsDesktop();
    const [index, setIndex] = useState(0);
    const [slideWidth, setSlideWidth] = useState(0);
    const [gapPx, setGapPx] = useState(28);
    const viewportRef = useRef(null);

    const measure = useCallback(() => {
        const viewport = viewportRef.current;
        if (!viewport) return;
        const styles = getComputedStyle(viewport.parentElement || viewport);
        const gap = parseFloat(styles.getPropertyValue('--cat-gap')) || 28;
        const width = (viewport.clientWidth - (DESKTOP_VISIBLE - 1) * gap) / DESKTOP_VISIBLE;
        setGapPx(gap);
        setSlideWidth(Math.max(0, width));
    }, []);

    useEffect(() => {
        if (!isDesktop) return undefined;
        measure();
        const viewport = viewportRef.current;
        const observer = typeof ResizeObserver !== 'undefined' && viewport
            ? new ResizeObserver(() => measure())
            : null;
        if (observer && viewport) observer.observe(viewport);
        window.addEventListener('resize', measure);
        return () => {
            if (observer) observer.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, [measure, products.length, isDesktop]);

    useEffect(() => {
        setIndex((prev) => {
            const max = Math.max(0, products.length - DESKTOP_VISIBLE);
            return Math.min(prev, max);
        });
    }, [products.length, isDesktop]);

    if (!products.length) return null;

    // Mobile/tablet: same as before — 2 per row, max 4 products
    if (!isDesktop) {
        return (
            <div className="product-grid-modern">
                {products.slice(0, MOBILE_HOME_LIMIT).map((product) => (
                    <HomeProductCard
                        key={product.id}
                        product={product}
                        onAddToCart={onAddToCart}
                        onOpenProduct={onOpenProduct}
                    />
                ))}
            </div>
        );
    }

    const maxIndex = Math.max(0, products.length - DESKTOP_VISIBLE);
    const showArrows = products.length > DESKTOP_VISIBLE;
    const stepPx = slideWidth + gapPx;
    const goPrev = () => setIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
    const goNext = () => setIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));

    return (
        <div
            className={`category-carousel ${showArrows ? 'has-arrows' : ''}`}
            style={{ '--cat-visible': DESKTOP_VISIBLE }}
        >
            {showArrows && (
                <button
                    type="button"
                    className="cat-carousel-arrow cat-prev"
                    onClick={goPrev}
                    aria-label="Previous products"
                >
                    <FaChevronLeft />
                </button>
            )}

            <div className="category-carousel-viewport" ref={viewportRef}>
                <div
                    className="category-carousel-track"
                    style={{
                        gap: `${gapPx}px`,
                        transform: slideWidth ? `translateX(-${index * stepPx}px)` : 'translateX(0)',
                    }}
                >
                    {products.map((product) => (
                        <div
                            key={product.id}
                            className="category-carousel-slide"
                            style={slideWidth ? { width: `${slideWidth}px`, flex: `0 0 ${slideWidth}px` } : undefined}
                        >
                            <HomeProductCard
                                product={product}
                                onAddToCart={onAddToCart}
                                onOpenProduct={onOpenProduct}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {showArrows && (
                <button
                    type="button"
                    className="cat-carousel-arrow cat-next"
                    onClick={goNext}
                    aria-label="Next products"
                >
                    <FaChevronRight />
                </button>
            )}
        </div>
    );
};

const ThemeHome = () => {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const [categories, setCategories] = useState([]);
    const [productsByCategory, setProductsByCategory] = useState({});
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [sideDrawerOpen, setSideDrawerOpen] = useState(false);
    const [currentSlide, setCurrentSlide] = useState(0);
    const [heroSlides, setHeroSlides] = useState([]);

    useEffect(() => {
        setPageSeo({
            title: `${SITE_NAME} | ${SITE_TAGLINE}`,
            description: 'Shop American-made decorative bells, home accents, and Charlie Bells collections. Secure checkout with fast US shipping.',
            path: '/',
        });

        injectJsonLd('seo-org-jsonld', {
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: SITE_NAME,
            url: SITE_URL,
            logo: `${SITE_URL}/src/assets/images/favicon-bys.svg`,
            description: SITE_TAGLINE,
        });

        injectJsonLd('seo-website-jsonld', {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: SITE_NAME,
            url: SITE_URL,
            potentialAction: {
                '@type': 'SearchAction',
                target: `${SITE_URL}/all-products?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
            },
        });

        return () => {
            removeJsonLd('seo-org-jsonld');
            removeJsonLd('seo-website-jsonld');
        };
    }, []);

    // Fetch hero slides from website settings
    useEffect(() => {
        const fetchHeroSlides = async () => {
            try {
                const response = await websiteSettingsApi.getWebsiteSettings();
                if (response.success && response.data && response.data.hero) {
                    const heroSettings = response.data.hero;
                    
                    // Build slides array from settings
                    const slides = [];
                    for (let i = 1; i <= 4; i++) {
                        const imageSetting = heroSettings.find(s => s.key === `hero_slide_${i}`);
                        const titleSetting = heroSettings.find(s => s.key === `hero_title_${i}`);
                        const descSetting = heroSettings.find(s => s.key === `hero_description_${i}`);
                        
                        if (imageSetting && imageSetting.value) {
                            slides.push({
                                image: imageSetting.value,
                                title: titleSetting?.value || `Slide ${i}`,
                                description: descSetting?.value || ''
                            });
                        }
                    }
                    
                    // Only use defaults if no slides found in settings
                    if (slides.length === 0) {
                        setHeroSlides([
                            {
                                image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDE8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5Db21lIFNob3AgTm93ITwvdGV4dD4KPHN2Zz4=",
                                title: "Industrial Chemical Supply",
                                description: "Reliable detergents and chemical essentials for business and household needs."
                            },
                            {
                                image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDI8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5EZWFscyAmIE9mZmVycyE8L3RleHQ+Cjwvc3ZnPg==",
                                title: "Bulk Detergent & Cleaning Range",
                                description: "High-performance detergents and cleaning products for daily use and home care operations."
                            }
                        ]);
                    } else {
                        setHeroSlides(slides);
                    }
                } else {
                    // Fallback to defaults if settings not available
                    setHeroSlides([
                        {
                            image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDE8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5Db21lIFNob3AgTm93ITwvdGV4dD4KPHN2Zz4=",
                            title: "Industrial Chemical Supply",
                            description: "Trusted detergents and cleaning solutions for every operational need."
                        },
                        {
                            image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDI8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5EZWFscyAmIE9mZmVycyE8L3RleHQ+Cjwvc3ZnPg==",
                            title: "Bulk Detergent Range",
                            description: "High-performance cleaning products designed for daily use and home care operations."
                        }
                    ]);
                }
            } catch (error) {
                console.error('Error fetching hero slides:', error);
                // Fallback on error
                setHeroSlides([
                    {
                        image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDE8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5Db21lIFNob3AgTm93ITwvdGV4dD4KPHN2Zz4=",
                        title: "Industrial Chemical Supply",
                        description: "Trusted detergents and cleaning solutions for every operational need."
                    },
                    {
                        image: "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxNjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjE2MDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjZGRkIi8+Cjx0ZXh0IHg9IjgwMCIgeT0iMzAwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iNDAiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5IZXJvIFNsaWRlIDI8L3RleHQ+Cjx0ZXh0IHg9IjgwMCIgeT0iMzQwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9IiM5OTk5OTkiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5EZWFscyAmIE9mZmVycyE8L3RleHQ+Cjwvc3ZnPg==",
                        title: "Bulk Detergent Range",
                        description: "High-performance cleaning products designed for daily use and home care operations."
                    }
                ]);
            }
        };
        
        fetchHeroSlides();
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            handleNextSlide();
        }, 6000);
        return () => clearInterval(interval);
    }, [heroSlides.length]);

    const handleNextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    };

    const handlePrevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const categoriesData = await themeApi.getCategories();
                if (!categoriesData || !Array.isArray(categoriesData)) return;

                const activeCategories = categoriesData.filter(cat => cat.is_active);
                setCategories(activeCategories);

                const productsData = {};
                for (const category of activeCategories) {
                    const response = await themeApi.getProductsByCategory(category.id, { limit: 50 });
                    const products = response.products || response || [];
                    productsData[category.id] = Array.isArray(products) ? products : [];
                }
                setProductsByCategory(productsData);
            } catch (error) {
                console.error('Error:', error);
                toast.error('Failed to load products');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleAddToCart = (product) => {
        addToCart({
            ...product,
            price: effectivePrice(product)
        });
        toast.success(`${product.name} added to cart!`);
    };

    if (loading || heroSlides.length === 0) return (
        <div className="loader-container">
            <div className="theme-loader"></div>
            <p>Loading BackYardSports...</p>
        </div>
    );

    return (
        <div className="home-modern-layout">
            <TopBar 
                onMenuToggle={() => setSideDrawerOpen(true)}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                handleSearch={(e) => {
                    e.preventDefault();
                    if (searchQuery.trim()) navigate(`/all-products?search=${searchQuery}`);
                }}
            />

            {/* --- HERO SECTION WITH ARROWS --- */}
            <section className="hero-wrapper">
                <div className="container position-relative">
                    
                    {/* Navigation Arrows */}
                    <button className="slider-arrow prev-arrow" onClick={handlePrevSlide}>
                        <FaChevronLeft />
                    </button>
                    <button className="slider-arrow next-arrow" onClick={handleNextSlide}>
                        <FaChevronRight />
                    </button>

                    <div className="hero-grid">
                        <div className="hero-info-col">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={currentSlide}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -20 }}
                                    transition={{ duration: 0.5 }}
                                >
                                    <span className="hero-tag">Premium Quality • Professional Grade</span>
                                    <h1 className="hero-title">{heroSlides[currentSlide].title}</h1>
                                    <p className="hero-desc">{heroSlides[currentSlide].description}</p>
                                    <div className="hero-btns">
                                        <Link to="/all-products" className="btn-main">Shop Now <FaArrowRight /></Link>
                                        <Link to="/all-products" className="btn-sec">View Catalog</Link>
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        <div className="hero-visual-col">
                            <div className="image-frame">
                                <motion.img 
                                    key={currentSlide}
                                    src={heroSlides[currentSlide].image}
                                    initial={{ scale: 1.1, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ duration: 0.8 }}
                                    className="hero-img"
                                />
                                <div className="floating-badge">
                                    <FaStar /> <span>#1 in U.S</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div className="hero-dots">
                        {heroSlides.map((_, i) => (
                            <div key={i} className={`dot ${i === currentSlide ? 'active' : ''}`} onClick={() => setCurrentSlide(i)} />
                        ))}
                    </div>
                </div>
            </section>

            {/* --- PRODUCTS SECTION --- */}
            <section className="content-area container">
                {categories.map((category) => (
                    <div key={category.id} className="category-group">
                        <div className="group-header">
                            <div>
                                <h2 className="group-title">{category.name}</h2>
                                <div className="title-line"></div>
                            </div>
                            <Link to={`/category/${category.id}`} className="view-link">Explore All</Link>
                        </div>

                        <CategoryProducts
                            products={productsByCategory[category.id] || []}
                            onAddToCart={handleAddToCart}
                            onOpenProduct={(product) => navigate(productPath(product))}
                        />
                    </div>
                ))}
            </section>

            {/* <section className="feature-strip">
                <div className="container">
                    <div className="feature-grid">
                        <div className="feat-box"><FaTruck className="f-icon" /> <div><h6>Fast Delivery</h6><p>Same day dispatch</p></div></div>
                        <div className="feat-box"><FaShieldAlt className="f-icon" /> <div><h6>Tested Products</h6><p>100% Original products</p></div></div>
                        <div className="feat-box"><FaHeadset className="f-icon" /> <div><h6>24/7 Support</h6><p>Professional service</p></div></div>
                    </div>
                </div>
            </section> */}

            <ThemeFooter />
            <SideDrawer isOpen={sideDrawerOpen} onClose={() => setSideDrawerOpen(false)} />
        </div>
    );
};

export default ThemeHome;