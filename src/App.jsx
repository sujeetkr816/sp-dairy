import {
  MARKETPLACE_CATEGORIES,
  MARKETPLACE_PRODUCTS,
  calculateBulkDelivery,
} from "./marketplaceData";
import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";
import "./App.css";

const BUSINESS = {
  name: "DAILYORA",
  tagline: "Everyday Needs. One Destination.",
  slogan: "Everyday Needs. One Destination.",
  founder: "Sujeet Kumar",
  founderImage: "/dailyora-couple.png",
  cowImage: "/dailyora-hero.png",
  phone: "+91 9113731992",
  phoneLink: "tel:+919113731992",
  email: "singhsujeet435@gmail.com",
  emailLink: "mailto:singhsujeet435@gmail.com",
  address:
    "Village - Niu, P.O. - Nad, P.S. - Shivsagar, District - Rohtas, Bihar, PIN - 821113, Sasaram, India",
  maps: "https://goo.gl/maps/e3AqtyGcaV3NdEKn7",
  whatsapp: "https://wa.me/919113731992",
  instagram: "https://www.instagram.com/sujeet.xp?jplx=NnMxYjM2bXVqbnY=",
  facebook: "https://www.facebook.com/profile.php?id=100008235226960",
  youtube: "https://youtube.com/@sujeetkr816?si=xQAyEDo_Lp1cbj8v",
  linkedin: "https://www.linkedin.com/in/iamsujeetkumar/",
};

const PRODUCTS = [
  {
    id: 1,
    name: "Fresh Cow Milk",
    category: "Milk",
    description: "Fresh and nutritious cow milk for your family.",
    image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=800",
    variants: [
      { size: "500 ml", price: 30 },
      { size: "1 Litre", price: 58 },
    ],
    tag: "Fresh Daily",
  },
  {
    id: 2,
    name: "Pure Buffalo Milk",
    category: "Milk",
    description: "Rich, creamy and wholesome buffalo milk.",
    image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=800",
    variants: [
      { size: "500 ml", price: 35 },
      { size: "1 Litre", price: 68 },
    ],
    tag: "Rich & Creamy",
  },
  {
    id: 3,
    name: "Fresh Paneer",
    category: "Dairy Products",
    description: "Soft and fresh paneer made from quality milk.",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800",
    variants: [
      { size: "200 g", price: 70 },
      { size: "500 g", price: 165 },
      { size: "1 kg", price: 320 },
    ],
    tag: "Fresh",
  },
  {
    id: 4,
    name: "Natural Dahi",
    category: "Dairy Products",
    description: "Thick, creamy and naturally delicious curd.",
    image: "https://images.unsplash.com/photo-1571212515416-fef01fc43637?w=800",
    variants: [
      { size: "250 g", price: 25 },
      { size: "500 g", price: 45 },
      { size: "1 kg", price: 85 },
    ],
    tag: "Homemade Taste",
  },
  {
    id: 5,
    name: "Pure Desi Ghee",
    category: "Farm & Organic",
    description: "Traditional taste and rich aroma of pure ghee.",
    image: "https://images.unsplash.com/photo-1630412209376-4a1f1f3c8c9b?w=800",
    variants: [
      { size: "250 ml", price: 180 },
      { size: "500 ml", price: 350 },
      { size: "1 Litre", price: 680 },
    ],
    tag: "Premium",
  },
  {
    id: 6,
    name: "Fresh Butter",
    category: "Dairy Products",
    description: "Smooth and creamy butter for everyday use.",
    image: "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=800",
    variants: [
      { size: "100 g", price: 55 },
      { size: "200 g", price: 105 },
      { size: "500 g", price: 250 },
    ],
    tag: "Creamy",
  },
  {
    id: 7,
    name: "Khoa (Mawa)",
    category: "Dairy Products",
    description: "Quality mawa for sweets and traditional recipes.",
    image: "https://images.unsplash.com/photo-1605197161470-5d6e3c6f2c3c?w=800",
    variants: [
      { size: "250 g", price: 90 },
      { size: "500 g", price: 175 },
      { size: "1 kg", price: 340 },
    ],
    tag: "Traditional",
  },
  {
    id: 8,
    name: "Fresh Chhena",
    category: "Dairy Products",
    description: "Fresh chhena, perfect for traditional sweets.",
    image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800",
    variants: [
      { size: "250 g", price: 75 },
      { size: "500 g", price: 145 },
      { size: "1 kg", price: 280 },
    ],
    tag: "Fresh",
  },
  {
    id: 9,
    name: "Goyatha",
    category: "Farm & Organic",
    description: "A traditional dairy favourite for your home.",
    image: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=800",
    variants: [
      { size: "250 g", price: 60 },
      { size: "500 g", price: 115 },
      { size: "1 kg", price: 220 },
    ],
    tag: "Special",
  },
];


const CATEGORIES = [
  "All Products",
  "Vegetables",
  "Fruits",
  "Pulses",
  "Grains",
  "Milk",
  "Dairy Products",
  "Farm & Organic",
  "Grocery",
  "Food & Mess",
];


function readSavedAddress() {
  const emptyAddress = {
    name: "",
    mobile: "",
    address: "",
    city: "Sasaram",
    pincode: "821113",
  };

  try {
    return {
      ...emptyAddress,
      ...(JSON.parse(localStorage.getItem("sp-dairy-address")) || {}),
    };
  } catch {
    return emptyAddress;
  }
}

function SocialLinks() {
  return (
    <div className="social-links">
      <a href={BUSINESS.instagram} target="_blank" rel="noreferrer" className="social-icon instagram" aria-label="Instagram" title="Instagram">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="17.5" cy="6.8" r="1.2" fill="currentColor" />
        </svg>
      </a>

      <a href={BUSINESS.facebook} target="_blank" rel="noreferrer" className="social-icon facebook" aria-label="Facebook" title="Facebook">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8z" />
        </svg>
      </a>

      <a href={BUSINESS.whatsapp} target="_blank" rel="noreferrer" className="social-icon whatsapp" aria-label="WhatsApp" title="WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L4 20l1.2-4a8.2 8.2 0 1 1 15-4.3Z" />
          <path fill="currentColor" d="M9 7.7c-.3-.6-.6-.6-.9-.6h-.5c-.2 0-.6.1-.9.5-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.2.2 2.1 3.3 5.1 4.5 2.5 1 3 .8 3.5.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.1-1.4-.1-.1-.3-.2-.7-.4l-2-.9c-.3-.1-.5-.2-.7.2-.2.3-.8.9-1 1.1-.2.2-.4.2-.7.1-.3-.2-1.2-.4-2.3-1.4-.8-.7-1.4-1.6-1.6-1.9-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6Z" />
        </svg>
      </a>

      <a href={BUSINESS.youtube} target="_blank" rel="noreferrer" className="social-icon youtube" aria-label="YouTube" title="YouTube">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="4" fill="currentColor" />
          <path d="M10 9v6l5-3z" fill="#142f21" />
        </svg>
      </a>

      <a href={BUSINESS.linkedin} target="_blank" rel="noreferrer" className="social-icon linkedin" aria-label="LinkedIn" title="LinkedIn">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M5.2 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3.5 9h3.4v11H3.5zm5.5 0h3.2v1.5h.1a3.5 3.5 0 0 1 3.2-1.8c3.4 0 4 2.2 4 5V20h-3.4v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V20H9z" />
        </svg>
      </a>
    </div>
  );
}

function FounderPhoto({ className = "" }) {
  return (
    <img
      className={`founder-photo ${className}`}
      src={BUSINESS.founderImage}
      alt="Sujeet Kumar, Founder of S&P Dairy"
      onError={(event) => {
        event.currentTarget.style.display = "none";
      }}
    />
  );
}

function FoodMessSection() {
  const [mealType, setMealType] = useState("Lunch");
  const [day, setDay] = useState("Monday");
  const [sundayChoice, setSundayChoice] = useState("Chicken");
  const [plan, setPlan] = useState("Monthly Mess Plan");
  const [customerName, setCustomerName] = useState("");
  const [mobile, setMobile] = useState("");
  const [people, setPeople] = useState("1");
const [selectedExtras, setSelectedExtras] = useState([]);

const extraItems = [
  { name: "Extra Roti", price: 5, unit: "piece" },
  { name: "Extra Rice", price: 5, unit: "serving" },
  { name: "Chicken", price: 25, unit: "piece" },
  { name: "Fish", price: 20, unit: "piece" },
  { name: "Egg Curry", price: 10, unit: "piece" },
];
  const weeklyMenu = {
    Monday: {
      Lunch: "Rice, Dal, Sabji, Salad",
      Dinner: "5 Roti + Sabji",
    },
    Tuesday: {
      Lunch: "Rice, Dal, Chokha",
      Dinner: "5 Roti + Sabji",
    },
    Wednesday: {
      Lunch: "Rice, Dal, Bhujia",
      Dinner: "5 Roti + Sabji + Bhujia",
    },
    Thursday: {
      Lunch: "Rice, Dal, Sabji, Salad",
      Dinner: "5 Roti + Sabji",
    },
    Friday: {
      Lunch: "Rice, Dal, Chokha",
      Dinner: "5 Roti + Sabji",
    },
    Saturday: {
      Lunch: "Rice, Dal, Bhujia",
      Dinner: "5 Roti + Sabji + Bhujia",
    },
    Sunday: {
      Lunch: "Rice, Dal + Your Choice",
      Dinner: "5 Roti + Paneer Sabji",
    },
  };

  const isSunday = day === "Sunday";

  const priceText =
    plan === "Monthly Mess Plan"
      ? "₹3,300 per person per month"
      : mealType === "Lunch"
      ? sundayChoice === "Chicken" && isSunday
        ? "₹80 (Chicken lunch)"
        : "₹50 base lunch; special choice price to be confirmed"
      : "₹60 regular dinner; Sunday paneer dinner price to be confirmed";

  const sendBooking = () => {
    if (!customerName.trim() || !mobile.trim()) {
      alert("Please enter your name and mobile number.");
      return;
    }

    const menu = isSunday
      ? mealType === "Lunch"
        ? `Rice, Dal + ${sundayChoice} Curry (2 pieces)`
        : weeklyMenu[day][mealType]
      : weeklyMenu[day][mealType];
     const extrasText = selectedExtras.length
  ? selectedExtras.map((item) =>
      `${item.name} - ₹${item.price}/${item.unit}`
    ).join("\n")
  : "No extra items selected";

    const message = `DAILYORA FOOD & MESS BOOKING
Name: ${customerName}
Mobile: ${mobile}
Plan: ${plan}
Day: ${day}
Meal: ${mealType}
Menu: ${menu}
People: ${people}
Extra Items:
${extrasText}
Price: ${priceText}

Please confirm my booking and final amount.`;

    window.open(
      `https://wa.me/919113731992?text=${encodeURIComponent(message)}`,
      "_blank"
    );
  };

  return (
    <section className="food-mess-section">
      <div className="section-heading">
        <span className="eyebrow">DAILYORA FOOD & MESS</span>
        <h2>Fresh Meals, Every Day</h2>
        <p>Homely food with a weekly menu and monthly mess facility.</p>
      </div>

      <div className="mess-plan-card">
        <span>MONTHLY MESS PLAN</span>
        <h2>₹3,300 <small>/ person / month</small></h2>
        <p>Regular lunch and dinner as per the weekly menu.</p>
      </div>

      <div className="mess-menu-card">
        <h3>Weekly Food Menu</h3>

        <div className="mess-day-tabs">
          {Object.keys(weeklyMenu).map((item) => (
            <button
              key={item}
              className={day === item ? "active" : ""}
              onClick={() => setDay(item)}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mess-meals">
          <div>
            <span>☀️ Lunch</span>
            <p>{weeklyMenu[day].Lunch}</p>
          </div>
          <div>
            <span>🌙 Dinner</span>
            <p>{weeklyMenu[day].Dinner}</p>
          </div>
        </div>

        {isSunday && (
          <div className="sunday-choice">
            <label>Choose Sunday Lunch Special</label>
            <select
              value={sundayChoice}
              onChange={(event) => setSundayChoice(event.target.value)}
            >
              <option value="Chicken">Chicken Curry – 2 pieces</option>
              <option value="Fish">Fish – 2 pieces</option>
              <option value="Egg">Egg Curry – 2 pieces</option>
            </select>
          </div>
        )}
      </div>

      <div className="mess-booking-card">
        <h3>Book Your Meal</h3>

        <label>Booking Plan</label>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option>Monthly Mess Plan</option>
          <option>Single-Day Booking</option>
        </select>

        {plan === "Single-Day Booking" && (
          <>
            <label>Select Day</label>
            <select value={day} onChange={(e) => setDay(e.target.value)}>
              {Object.keys(weeklyMenu).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>

            <label>Select Meal</label>
            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
            >
              <option>Lunch</option>
              <option>Dinner</option>
            </select>
          </>
        )}

        <label>Your Name</label>
        <input
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          placeholder="Enter your name"
        />

        <label>Mobile Number</label>
        <input
          value={mobile}
          onChange={(e) => setMobile(e.target.value)}
          placeholder="Enter mobile number"
          inputMode="numeric"
        />

        <label>Number of People</label>
        <input
          type="number"
          min="1"
          value={people}
          onChange={(e) => setPeople(e.target.value)}
        />

        <div className="mess-price">
          <span>Estimated price</span>
          <strong>{priceText}</strong>
        </div>

        <button className="mess-book-button" onClick={sendBooking}>
          Book on WhatsApp
        </button>
      </div>

      
<div className="mess-extra-charges">
  <h3>Extra Items & Charges</h3>
  <p>Select extra items to add them to your booking.</p>

  <div className="extra-items-list">
    {extraItems.map((item) => {
      const isAdded = selectedExtras.some(
        (extra) => extra.name === item.name
      );

      return (
        <div className="extra-item-row" key={item.name}>
          <div className="extra-item-info">
            <strong>{item.name}</strong>
            <span>₹{item.price} / {item.unit}</span>
          </div>

          <button
            type="button"
            className={isAdded ? "extra-added-button" : "extra-add-button"}
            onClick={() =>
              setSelectedExtras((current) =>
                isAdded
                  ? current.filter((extra) => extra.name !== item.name)
                  : [...current, item]
              )
            }
          >
            {isAdded ? "✓ Added" : "+ Add"}
          </button>
        </div>
      );
    })}
  </div>

  <div className="selected-extras-summary">
    <strong>Selected Items: {selectedExtras.length}</strong>
    <strong>
      Extra Total: ₹
      {selectedExtras.reduce((total, item) => total + item.price, 0)}
    </strong>
  </div>
</div>

        
    </section>
  );
}

function App() {
  const [websiteProducts, setWebsiteProducts] = useState(PRODUCTS);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState("All Products");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [customer, setCustomer] = useState(readSavedAddress);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");
  const [favourites, setFavourites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("dailyora-favourites") || "[]");
    } catch {
      return [];
    }
  });
  const [showFavourites, setShowFavourites] = useState(false);

  useEffect(() => {
    localStorage.setItem("dailyora-favourites", JSON.stringify(favourites));
  }, [favourites]);
  const [orderSubmitting, setOrderSubmitting] = useState(false);

  const [booking, setBooking] = useState({
    name: "",
    mobile: "",
    eventType: "Wedding",
    eventDate: "",
    guests: "",
    products: "",
    deliveryAddress: "",
    notes: "",
  });

  const today = new Date().toISOString().split("T")[0];

  
const marketplaceProductImages = {
  Tomato: "/tomato.png",
  Potato: "/potato.png",
  Onion: "/onion.png",
  Garlic: "/garlic.png",
  "Green Chilli": "/green-chilli.png",
  Ginger: "/ginger.png",
  "Green Peas": "/green-peas.png",
  "Lady Finger": "/lady-finger.png",
  Brinjal: "/brinjal.png",
  Cucumber: "/cucumber.png",
  "Bitter Gourd": "/bitter-gourd.png",
  Carrot: "/carrot.png",
  Radish: "/radish.png",
};

const marketplaceProducts = MARKETPLACE_PRODUCTS.map((product) => ({
  ...product,
  description: `Fresh ${product.name} available at DAILYORA.`,
  image: marketplaceProductImages[product.name] || "",
  variants: product.quantities.map((quantity) => ({
    size: quantity,
    price: null,
  })),
  tag: product.bulkBookingRequired
    ? "Bulk Booking Available"
    : "Fresh Product",
}));

const allProducts = [...websiteProducts, ...marketplaceProducts];



  function toggleFavourite(product) {
    const favouriteId = `${product.category}-${product.id}`;

    setFavourites((current) =>
      current.includes(favouriteId)
        ? current.filter((id) => id !== favouriteId)
        : [...current, favouriteId]
    );
  }

  function showNotice(message) {
    setNotice(message);
    window.clearTimeout(showNotice.timeoutId);
    showNotice.timeoutId = window.setTimeout(() => setNotice(""), 2800);
  }

  // Live Firestore product connection
  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "products"),
      (snapshot) => {
        const firestoreProducts = snapshot.docs.map((item) => {
          const product = item.data();
          const productName = product.name || "Dairy Product";

          const variants =
            Array.isArray(product.variants) && product.variants.length > 0
              ? product.variants.map((variant) => ({
                  size: variant.size || product.unit || "1 unit",
                  price: Number(variant.price ?? product.price ?? 0),
                }))
              : [
                  {
                    size: product.unit || "1 unit",
                    price: Number(product.price) || 0,
                  },
                ];

          return {
            ...product,
            id: item.id,
            name: productName,
            category:
              product.category ||
              (productName.toLowerCase().includes("milk")
                ? "Milk"
                : "Dairy Products"),
            description:
              product.description ||
              "Fresh and quality dairy product from S&P Dairy.",
            image: product.image || "",
            variants,
            tag: product.tag || "Fresh Daily",
          };
        });

        // Original products remain available.
        // Firestore products update matching products by name.
        const mergedProducts = [...PRODUCTS];

        firestoreProducts.forEach((firestoreProduct) => {
          const existingIndex = mergedProducts.findIndex(
            (oldProduct) =>
              oldProduct.name.trim().toLowerCase() ===
              firestoreProduct.name.trim().toLowerCase()
          );

          if (existingIndex >= 0) {
            mergedProducts[existingIndex] = {
              ...mergedProducts[existingIndex],
              ...firestoreProduct,
              image:
                firestoreProduct.image ||
                mergedProducts[existingIndex].image,
            };
          } else {
            mergedProducts.push(firestoreProduct);
          }
        });

        setWebsiteProducts(mergedProducts);
      },
      (error) => {
        console.error("Website products error:", error);
        showNotice("Products could not be updated. Please refresh.");
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return allProducts.filter((product) => {
      const categoryMatch =
        category === "All Products" || product.category === category;

      const searchableText = [
        product.name,
        product.category,
        product.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const searchMatch = searchableText.includes(searchTerm);
      const favouriteId = `${product.category}-${product.id}`;
      const favouriteMatch = !showFavourites || favourites.includes(favouriteId);

      return categoryMatch && searchMatch && favouriteMatch;
    });
  }, [allProducts, category, search, showFavourites, favourites]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  

  function addToCart(product) {
    const variantIndex = selectedVariants[product.id] ?? 0;
    const variant = product.variants[variantIndex];

    if (!variant) {
      showNotice("Product quantity is unavailable");
      return;
    }

    if (
      variant.price === null ||
      variant.price === undefined ||
      Number(variant.price) <= 0
    ) {
      showNotice("Price not available yet. Please contact DAILYORA.");
      return;
    }

    if (Number(product.stock) === 0) {
      showNotice("This product is currently out of stock");
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) =>
          item.productId === product.id &&
          item.size === variant.size
      );

      if (existing) {
        return current.map((item) =>
          item.productId === product.id && item.size === variant.size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...current,
        {
          productId: product.id,
          name: product.name,
          size: variant.size,
          price: Number(variant.price),
          quantity: 1,
        },
      ];
    });

    showNotice(`${product.name} added to cart!`);
  }


  function changeQuantity(productId, size, change) {
    setCart((current) =>
      current
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function removeItem(productId, size) {
    setCart((current) =>
      current.filter(
        (item) => !(item.productId === productId && item.size === size)
      )
    );
    showNotice("Product removed from cart");
  }

  function updateCustomer(field, value) {
    setCustomer((current) => ({ ...current, [field]: value }));
  }

  function updateBooking(field, value) {
    setBooking((current) => ({ ...current, [field]: value }));
  }

  function handleBookingSubmit(event) {
    event.preventDefault();

    if (!booking.name.trim()) {
      showNotice("Please enter your name");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(booking.mobile)) {
      showNotice("Please enter a valid 10-digit mobile number");
      return;
    }

    if (!booking.eventDate || booking.eventDate < today) {
      showNotice("Please select a valid event date");
      return;
    }

    if (!booking.guests || Number(booking.guests) < 1) {
      showNotice("Please enter the expected number of guests");
      return;
    }

    if (!booking.products.trim()) {
      showNotice("Please mention the products you need");
      return;
    }

    if (!booking.deliveryAddress.trim()) {
      showNotice("Please enter the event delivery address");
      return;
    }

    const message = `Hello S&P Dairy,

I want to make an advance booking enquiry for my event.

Customer Name: ${booking.name}
Mobile Number: ${booking.mobile}
Event Type: ${booking.eventType}
Event Date: ${booking.eventDate}
Expected Guests: ${booking.guests}

Required Products and Quantity:
${booking.products}

Delivery Address:
${booking.deliveryAddress}

Additional Details:
${booking.notes || "Not provided"}

Please contact me to discuss product availability, pricing and booking confirmation.

Thank you.
${BUSINESS.name}`;

    window.open(
      `${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );

    showNotice("Your booking enquiry is ready on WhatsApp");

    setBooking({
      name: "",
      mobile: "",
      eventType: "Wedding",
      eventDate: "",
      guests: "",
      products: "",
      deliveryAddress: "",
      notes: "",
    });
  }

  function saveAddress(event) {
    event.preventDefault();

    if (!customer.name.trim()) {
      showNotice("Please enter your name");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(customer.mobile)) {
      showNotice("Please enter a valid 10-digit mobile number");
      return;
    }

    if (!customer.address.trim()) {
      showNotice("Please enter your delivery address");
      return;
    }

    if (!/^\d{6}$/.test(customer.pincode)) {
      showNotice("Please enter a valid 6-digit PIN code");
      return;
    }

    localStorage.setItem("sp-dairy-address", JSON.stringify(customer));
    setAddressOpen(false);
    showNotice("Delivery address saved successfully");
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      showNotice("Location is not supported by this browser");
      return;
    }

    showNotice("Getting your location...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapAddress = `https://www.google.com/maps?q=${latitude},${longitude}`;
        updateCustomer("address", mapAddress);
        showNotice("Location added. Please save your address.");
      },
      () => {
        showNotice("Unable to get location. Please enter address manually.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function placeOrder() {
    if (cart.length === 0) {
      showNotice("Your cart is empty");
      return;
    }

    if (
      !customer.name.trim() ||
      !customer.mobile.trim() ||
      !customer.address.trim() ||
      !customer.pincode.trim()
    ) {
      setCartOpen(false);
      setAddressOpen(true);
      showNotice("Please add your delivery details first");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(customer.mobile)) {
      showNotice("Please enter a valid 10-digit mobile number");
      setAddressOpen(true);
      return;
    }

    if (!/^\d{6}$/.test(customer.pincode)) {
      showNotice("Please enter a valid 6-digit PIN code");
      setAddressOpen(true);
      return;
    }

    if (orderSubmitting) return;

    setOrderSubmitting(true);

    const orderItems = cart.map((item) => ({
      productId: String(item.productId),
      name: item.name,
      size: item.size,
      price: Number(item.price),
      quantity: Number(item.quantity),
      subtotal: Number(item.price) * Number(item.quantity)
    }));

    const orderData = {
      customerName: customer.name.trim(),
      phone: customer.mobile.trim(),
      address: customer.address.trim(),
      city: customer.city.trim(),
      pincode: customer.pincode.trim(),
      items: orderItems,
      totalAmount: Number(cartTotal),
      status: "Pending",
      paymentMethod: "To be confirmed",
      paymentStatus: "Pending",
      source: "Website",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const orderLines = orderItems
      .map(
        (item) =>
          `${item.name} (${item.size}) x ${item.quantity} = ₹${item.subtotal}`
      )
      .join("\n");

    const message = `Hello S&P Dairy, I have placed an order.

Order ID: Will be shared after confirmation
Customer: ${customer.name}
Mobile: ${customer.mobile}
Delivery Address: ${customer.address}
City: ${customer.city}
PIN: ${customer.pincode}

Order Details:
${orderLines}

Total Amount: ₹${cartTotal}

Please confirm my order.`;

    // Open a blank tab during the click so the browser does not block WhatsApp
    // after the Firebase save finishes.
    const whatsappWindow = window.open("about:blank", "_blank");

    try {
      const orderRef = await addDoc(collection(db, "orders"), orderData);

      const whatsappMessage = message.replace(
        "Order ID: Will be shared after confirmation",
        `Order ID: ${orderRef.id}`
      );

      const whatsappUrl =
        `${BUSINESS.whatsapp}?text=${encodeURIComponent(whatsappMessage)}`;

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        // If the browser blocks the popup, open WhatsApp in the current tab.
        window.location.assign(whatsappUrl);
      }

      setCart([]);
      setCartOpen(false);
      showNotice(`Order placed successfully! Order ID: ${orderRef.id}`);
    } catch (error) {
      if (whatsappWindow) whatsappWindow.close();
      console.error("Order submission error:", error);
      showNotice(
        "Order could not be saved. Please try again or contact us on WhatsApp."
      );
    } finally {
      setOrderSubmitting(false);
    }
  }

  return (
    <div className="app">
      <div className="top-strip">
        <p>Everyday Essentials • One Convenient Destination</p>
        <a href={BUSINESS.phoneLink}>Call us: {BUSINESS.phone}</a>
      </div>

      <header className="navbar">
        <div className="navbar-left">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setMobileMenu((open) => !open)}
            aria-label={mobileMenu ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenu}
            aria-controls="dailyora-sidebar"
          >
            {mobileMenu ? "×" : "☰"}
          </button>
          <a className="brand" href="#home" aria-label="DAILYORA home">
            <span className="brand-mark">S&P</span>
            <span className="brand-copy">
              <strong>DAILYORA</strong>
              <small>{BUSINESS.tagline}</small>
            </span>
          </a>
        </div>
        <div className="navbar-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            placeholder="Search products, fruits, vegetables, dairy..."
            aria-label="Search products"
          />
          <button type="button" onClick={() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Search</button>
        </div>
        <div className="nav-actions">
          <button type="button" className="nav-text-action signin-action" onClick={() => showNotice("Customer sign-in will be enabled with secure account verification.")}>♙ Sign in</button>
          <button
            type="button"
            className={`nav-text-action favourite-action ${showFavourites ? "active" : ""}`}
            onClick={() => {
              setShowFavourites((current) => !current);
              setCategory("All Products");
              setSearch("");
              document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            {showFavourites ? "♡ All Products" : "♡ Favourite"}
          </button>
          <button className="cart-button" onClick={() => setCartOpen(true)}>🛒 Cart <span>{cartCount}</span></button>
        </div>
      </header>

      {mobileMenu && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close menu"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
        id="dailyora-sidebar"
        className={mobileMenu ? "shop-sidebar sidebar-open" : "shop-sidebar"}
        aria-label="DAILYORA navigation"
        aria-hidden={!mobileMenu}
      >
        <div className="sidebar-header">
          <div>
            <strong>DAILYORA</strong>
            <small>Explore your marketplace</small>
          </div>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMobileMenu(false)}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <div className="sidebar-content">
          <section className="sidebar-section sidebar-section-main">
            <p className="sidebar-heading">MAIN MENU</p>
            <a className="sidebar-link sidebar-anchor main-nav-link" href="#home">⌂ <span>Home</span></a>
          </section>

          <section className="sidebar-section sidebar-section-orders">
            <p className="sidebar-heading">YOUR ORDERS</p>
            <button type="button" className="sidebar-link" onClick={() => showNotice("Track Order will be available after secure customer verification.")}>📦 Track Order</button>
            <button type="button" className="sidebar-link" onClick={() => showNotice("Return requests will be available after secure customer verification.")}>↩ Return</button>
            <button type="button" className="sidebar-link" onClick={() => showNotice("Buy Again will be available after your verified order history is connected.")}>🔄 Buy Things Again</button>
          </section>

          <section className="sidebar-section sidebar-section-products">
            <p className="sidebar-heading">ALL PRODUCTS</p>
            {CATEGORIES.filter((item) => item !== "All Products").map((item) => (
              <button type="button" key={item} className={category === item ? "sidebar-link sidebar-link-active" : "sidebar-link"} onClick={() => {
                setCategory(item);
                window.setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
              }}>{item}</button>
            ))}
            <button type="button" className={category === "All Products" ? "sidebar-link sidebar-link-active" : "sidebar-link"} onClick={() => {
              setCategory("All Products");
              window.setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
            }}>View All Products</button>
          </section>

          <section className="sidebar-section sidebar-section-booking">
            <p className="sidebar-heading">BOOKING</p>
            <a className="sidebar-link sidebar-anchor" href="#booking">▣ <span>Advance Booking</span></a>
          </section>

          <section className="sidebar-section sidebar-section-about">
            <p className="sidebar-heading">ABOUT</p>
            <a className="sidebar-link sidebar-anchor" href="#about">ⓘ <span>About Us</span></a>
            <a className="sidebar-link sidebar-anchor" href="#founder">♙ <span>Founder</span></a>
          </section>

          <section className="sidebar-section sidebar-section-support">
            <p className="sidebar-heading">24×7 SUPPORT</p>
            <a className="sidebar-link sidebar-anchor" href={BUSINESS.phoneLink}>☎ <span>{BUSINESS.phone}</span></a>
            <a className="sidebar-link sidebar-anchor" href={BUSINESS.emailLink}>✉ <span>{BUSINESS.email}</span></a>
            <a className="sidebar-link sidebar-anchor" href="#contact">Help &amp; Support</a>
            <div className="sidebar-founder-credit">Sujeet Kumar <small>Founder</small></div>
          </section>
        </div>
      </aside>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">WELCOME TO DAILYORA</span>
            <h1>Everyday Needs. <span>One Destination.</span></h1>
            <p className="hero-slogan">{BUSINESS.slogan}</p>
            <p className="hero-description">
              Discover everyday essentials through one convenient local
              marketplace. Explore products and services from trusted
              local businesses and partners.
            </p>

            <div className="hero-buttons">
              <a href="#products" className="primary-button">Explore Available Products →</a>
              <a
                href={BUSINESS.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="secondary-button"
              >
                Order on WhatsApp
              </a>
            </div>

            <div className="hero-trust">
              <span>✓ Quality Products</span>
              <span>✓ Freshness Focused</span>
              <span>✓ Customer First</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-image-card cow-hero-card">
              <img
                className="hero-cow-photo"
                src={BUSINESS.cowImage}
                alt="DAILYORA dairy partner farm"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />

              <div className="cow-brand-overlay">
                <span className="cow-brand-mark">S&P</span>
                <div>
                  <strong>DAILYORA</strong>
                  <small>{BUSINESS.tagline}</small>
                </div>
              </div>

              <div className="cow-hero-caption">
                <span className="cow-caption-icon">🌿</span>
                <div>
                  <strong>Pure Goodness. Trusted Quality.</strong>
                  <small>Fresh dairy, closer to your family</small>
                </div>
              </div>
            </div>

            <div className="floating-note">
              DAILYORA<br />
              <strong>♥ Quality & Trust</strong>
            </div>
          </div>
        </section>

        <section className="benefits">
          <div className="benefit-item">
            <span>🥛</span>
            <div><strong>Fresh Dairy</strong><small>Everyday goodness</small></div>
          </div>
          <div className="benefit-item">
            <span>🌿</span>
            <div><strong>Quality Focus</strong><small>Carefully selected products</small></div>
          </div>
          <div className="benefit-item">
            <span>🚚</span>
            <div><strong>Easy Ordering</strong><small>Convenient order process</small></div>
          </div>
          <div className="benefit-item">
            <span>🤝</span>
            <div><strong>Customer First</strong><small>Your trust matters</small></div>
          </div>
        </section>

        <section className="products-section section" id="products">
          <div className="section-heading">
            <span className="eyebrow">OUR PRODUCTS</span>
            <h2>Explore Our Dairy Collection</h2>
            <p>Choose your favourites from our range of dairy products.</p>
          </div>

          <div className="product-toolbar">
            <div className="category-tabs">
              {CATEGORIES.map((item) => (
                <button
                  key={item}
                  className={category === item ? "category-tab active" : "category-tab"}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

        

{category === "Food & Mess" ? (
  <FoodMessSection />
) : (
  <>
    <div className="product-grid">
      {filteredProducts.map((product) => {
        const selectedIndex = selectedVariants[product.id] ?? 0;
        const selectedVariant =
          product.variants[selectedIndex] || product.variants[0];

        if (!selectedVariant) return null;

        const isOutOfStock =
          product.stock !== undefined && Number(product.stock) <= 0;

        const hasPrice =
          selectedVariant.price !== null &&
          selectedVariant.price !== undefined &&
          Number(selectedVariant.price) > 0;

        const isMarketplaceProduct = Boolean(product.quantities);
        const favouriteId = String(product.category) + "-" + String(product.id);
        const isFavourite = favourites.includes(favouriteId);

        return (
          <article className="product-card" key={product.id}>
            <div className="product-image-wrap">
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                />
              ) : (
                <div className="product-no-image">
                  {product.category === "Fruits" ? "🍎" :
                   product.category === "Vegetables" ? "🥬" :
                   product.category === "Rice & Wheat" ||
                   product.category === "Pulses & Grains" ? "🌾" :
                   product.category === "Grocery" ? "🛒" :
                   product.category === "Food & Mess" ? "🍱" : "🥛"}
                </div>
              )}

              <span className="product-tag">
                {isOutOfStock
                  ? "Out of Stock"
                  : !hasPrice
                  ? "Price Updating"
                  : product.tag}
              </span>
              <button
                type="button"
                className={`product-favourite-button ${isFavourite ? "is-favourite" : ""}`}
                onClick={() => toggleFavourite(product)}
                aria-label={isFavourite ? "Remove from favourites" : "Add to favourites"}
                aria-pressed={isFavourite}
              >
                {isFavourite ? "♥" : "♡"}
              </button>
            </div>

            <div className="product-info">
              <span className="product-category">
                {typeof product.category === "string" ? product.category : ""}
              </span>

              <h3>
                {typeof product.name === "string"
                  ? product.name
                  : product.name?.name || "Unnamed Product"}
              </h3>

              <p>{product.description}</p>

              <label
                className="variant-label"
                htmlFor={`variant-${product.id}`}
              >
                Select quantity
              </label>

              <select
                id={`variant-${product.id}`}
                value={selectedIndex}
                onChange={(event) =>
                  setSelectedVariants((current) => ({
                    ...current,
                    [product.id]: Number(event.target.value),
                  }))
                }
              >
                {product.variants.map((variant, index) => (
                  <option value={index} key={variant.size}>
                    {variant.size}
                    {variant.price !== null &&
                    variant.price !== undefined &&
                    Number(variant.price) > 0
                      ? ` — ₹${variant.price}`
                      : " — Price updating"}
                  </option>
                ))}
              </select>

              <div className="product-card-bottom">
                <strong className="product-price">
                  {hasPrice ? `₹${selectedVariant.price}` : "Price updating"}
                </strong>

                <button
                  className="add-button"
                  onClick={() => addToCart(product)}
                  disabled={isOutOfStock || !hasPrice}
                >
                  {isOutOfStock
                    ? "Unavailable"
                    : !hasPrice
                    ? "Coming Soon"
                    : "+ Add"}
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>

    {filteredProducts.length === 0 && (
      <div className="empty-products">
        <span>🔎</span>
        <h3>No products found</h3>
        <p>Try another product name or category.</p>
      </div>
    )}
  </>
)}


       </div>   
        </section>

        <section className="advance-booking-section section" id="booking">
          <div className="section-heading booking-heading">
            <span className="eyebrow">PLAN AHEAD WITH S&P DAIRY</span>
            <h2>Advance Booking for Your Special Events</h2>
            <p>
              Wedding, engagement, birthday or family function —
              plan your dairy requirements in advance.
            </p>
          </div>

          <div className="booking-layout">
            <div className="booking-info">
              <span className="booking-info-icon">🎉</span>
              <h3>Make Your Celebration Special</h3>
              <p>
                Tell us about your event and the dairy products you need.
                Our team will contact you to discuss availability,
                quantities and pricing.
              </p>

              <div className="booking-perks">
                <div><span>✓</span> Advance event enquiries</div>
                <div><span>✓</span> Bulk dairy product requirements</div>
                <div><span>✓</span> Discuss quantities and pricing</div>
                <div><span>✓</span> Direct WhatsApp communication</div>
              </div>

              <div className="booking-reminder">
                <strong>Planning a big event?</strong>
                <p>Contact us early so we can discuss your requirements.</p>
              </div>
            </div>

            <form className="booking-form" onSubmit={handleBookingSubmit}>
              <h3 className="booking-form-title">Submit Your Booking Enquiry</h3>

              <div className="booking-form-grid">
                <label>
                  Full Name *
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={booking.name}
                    onChange={(event) => updateBooking("name", event.target.value)}
                    required
                  />
                </label>

                <label>
                  Mobile Number *
                  <input
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={booking.mobile}
                    onChange={(event) =>
                      updateBooking(
                        "mobile",
                        event.target.value.replace(/\D/g, "").slice(0, 10)
                      )
                    }
                    inputMode="numeric"
                    maxLength="10"
                    required
                  />
                </label>

                <label>
                  Event Type *
                  <select
                    value={booking.eventType}
                    onChange={(event) => updateBooking("eventType", event.target.value)}
                    required
                  >
                    <option>Wedding</option>
                    <option>Engagement</option>
                    <option>Birthday</option>
                    <option>Anniversary</option>
                    <option>Family Function</option>
                    <option>Religious Function</option>
                    <option>Other</option>
                  </select>
                </label>

                <label>
                  Event Date *
                  <input
                    type="date"
                    min={today}
                    value={booking.eventDate}
                    onChange={(event) => updateBooking("eventDate", event.target.value)}
                    required
                  />
                </label>

                <label>
                  Expected Guests *
                  <input
                    type="number"
                    min="1"
                    placeholder="Approx. number of guests"
                    value={booking.guests}
                    onChange={(event) => updateBooking("guests", event.target.value)}
                    required
                  />
                </label>

                <label className="booking-full-width">
                  Required Products & Quantity *
                  <textarea
                    rows="3"
                    placeholder="Example: Milk 100 litres, Paneer 20 kg, Dahi 30 kg, Ghee 10 litres..."
                    value={booking.products}
                    onChange={(event) => updateBooking("products", event.target.value)}
                    required
                  />
                </label>

                <label className="booking-full-width">
                  Event Delivery Address *
                  <textarea
                    rows="2"
                    placeholder="Enter complete event address, area, city and PIN code"
                    value={booking.deliveryAddress}
                    onChange={(event) => updateBooking("deliveryAddress", event.target.value)}
                    required
                  />
                </label>

                <label className="booking-full-width">
                  Additional Details (Optional)
                  <textarea
                    rows="2"
                    placeholder="Any special requirements or instructions..."
                    value={booking.notes}
                    onChange={(event) => updateBooking("notes", event.target.value)}
                  />
                </label>
              </div>

              <button type="submit" className="booking-submit-button">
                Send Booking Enquiry on WhatsApp →
              </button>

              <p className="booking-privacy-note">
                Your enquiry will open in WhatsApp. Booking is not confirmed
                until S&P Dairy contacts you and confirms availability.
              </p>
            </form>
          </div>
        </section>

        <section className="about-section section" id="about">
          <div className="about-image">
            <img
              src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?w=1000"
              alt="Green dairy farm"
              loading="lazy"
            />
            <div className="about-image-label">From Farm to Family</div>
          </div>

          <div className="about-content">
            <span className="eyebrow">ABOUT S&P DAIRY</span>
            <h2>Good Food Begins With Good Quality.</h2>
            <p>
              S&P Dairy is a growing dairy business with a simple goal:
              to make quality dairy products accessible to families.
              We believe in freshness, care, trust and customer satisfaction.
            </p>
            <p>
              From everyday milk to delicious dairy favourites, our focus
              is on providing products that bring goodness to your table.
            </p>

            <div className="about-points">
              <div><span>✓</span> Quality-focused approach</div>
              <div><span>✓</span> Customer-friendly service</div>
              <div><span>✓</span> Commitment to freshness</div>
            </div>
            <a href="#contact" className="primary-button">Connect With Us →</a>
          </div>
        </section>

        <section className="founder-section section" id="founder">
          <div className="founder-card">
            <div className="founder-photo-wrap">
              <FounderPhoto />
              <span className="founder-photo-caption">Founder</span>
            </div>

            <div className="founder-content">
              <span className="eyebrow">MEET THE FOUNDER</span>
              <h2>{BUSINESS.founder}</h2>
              <h3>Founder of S&P Dairy</h3>
              <p>
                As a B.Tech student specializing in Information Technology
                at Haldia Institute of Technology, I have developed a strong
                foundation in programming, data structures, and algorithms.
                I am proficient in programming languages including Java and C,
                and have experience with databases and web development.
              </p>
              <p>
                I am passionate about using technology to solve real-world
                problems and building a business that focuses on quality,
                trust and customer satisfaction.
              </p>
              <div className="founder-contact-links">
                <a href={BUSINESS.phoneLink}>☎ Call Founder</a>
                <a href={BUSINESS.emailLink}>✉ Send Email</a>
              </div>
            </div>
          </div>
        </section>

        <section className="contact-section section" id="contact">
          <div className="section-heading">
            <span className="eyebrow">GET IN TOUCH</span>
            <h2>We Would Love to Hear From You</h2>
            <p>Have a question or want to know more? Contact S&P Dairy.</p>
          </div>

          <div className="contact-grid">
            <div className="contact-card">
              <span>📞</span>
              <h3>Phone</h3>
              <a href={BUSINESS.phoneLink}>{BUSINESS.phone}</a>
            </div>
            <div className="contact-card">
              <span>✉️</span>
              <h3>Email</h3>
              <a href={BUSINESS.emailLink}>{BUSINESS.email}</a>
            </div>
            <div className="contact-card">
              <span>📍</span>
              <h3>Business Address</h3>
              <p>{BUSINESS.address}</p>
              <a href={BUSINESS.maps} target="_blank" rel="noreferrer">
                Open Google Maps ↗
              </a>
            </div>
          </div>

          <div className="contact-cta">
            <div>
              <h3>Ready to order?</h3>
              <p>Connect with us directly on WhatsApp.</p>
            </div>
            <a
              href={BUSINESS.whatsapp}
              target="_blank"
              rel="noreferrer"
              className="whatsapp-button"
            >
              WhatsApp Us ↗
            </a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="footer-main">
          <div className="footer-brand">
            <a className="brand footer-brand-link" href="#home">
              <span className="brand-mark">S&P</span>
              <span className="brand-copy">
                <strong>DAILYORA</strong>
                <small>{BUSINESS.tagline}</small>
              </span>
            </a>
            <p>{BUSINESS.slogan}</p>
            <SocialLinks />
          </div>

          <div className="footer-links">
            <h3>Quick Links</h3>
            <a href="#home">Home</a>
            <a href="#products">Our Products</a>
            <a href="#booking">Advance Booking</a>
            <a href="#about">About Us</a>
            <a href="#founder">Founder</a>
            <a href="#contact">Contact</a>
          </div>

          <div className="footer-links">
            <h3>Contact</h3>
            <a href={BUSINESS.phoneLink}>{BUSINESS.phone}</a>
            <a href={BUSINESS.emailLink}>{BUSINESS.email}</a>
            <a href={BUSINESS.maps} target="_blank" rel="noreferrer">
              Our Location ↗
            </a>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} S&P Dairy. All rights reserved.</p>
          <p>Proudly Built &amp; Developed by <strong>Sujeet Kumar</strong></p>
        </div>
      </footer>

      {notice && <div className="toast-message" role="status">{notice}</div>}

      {cartOpen && (
        <div className="modal-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={(event) => event.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <span className="eyebrow">YOUR SELECTION</span>
                <h2>Shopping Cart ({cartCount})</h2>
              </div>
              <button className="close-button" onClick={() => setCartOpen(false)}>✕</button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <span>🛒</span>
                <h3>Your cart is empty</h3>
                <p>Add some fresh dairy products to get started.</p>
                <button className="primary-button" onClick={() => setCartOpen(false)}>
                  Explore Products
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={`${item.productId}-${item.size}`}>
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <small>{item.size} · ₹{item.price} each</small>
                        <button
                          className="remove-item"
                          onClick={() => removeItem(item.productId, item.size)}
                        >
                          Remove
                        </button>
                      </div>

                      <div className="quantity-control">
                        <button
                          aria-label={`Decrease ${item.name}`}
                          onClick={() => changeQuantity(item.productId, item.size, -1)}
                        >−</button>
                        <span>{item.quantity}</span>
                        <button
                          aria-label={`Increase ${item.name}`}
                          onClick={() => changeQuantity(item.productId, item.size, 1)}
                        >+</button>
                      </div>

                      <strong>₹{item.price * item.quantity}</strong>
                    </div>
                  ))}
                </div>

                <div className="cart-total">
                  <span>Subtotal</span>
                  <strong>₹{cartTotal}</strong>
                </div>
                <p className="cart-note">
                  Delivery charges, if applicable, will be confirmed while
                  confirming your order.
                </p>

                <button
                  className="address-button"
                  onClick={() => {
                    setCartOpen(false);
                    setAddressOpen(true);
                  }}
                >
                  Add / Update Delivery Address
                </button>
                <button
                  className="checkout-button"
                  onClick={placeOrder}
                  disabled={orderSubmitting}
                >
                  {orderSubmitting
                    ? "Placing Order..."
                    : `Place Order · ₹${cartTotal}`}
                </button>
              </>
            )}
          </aside>
        </div>
      )}

      {addressOpen && (
        <div className="modal-backdrop" onClick={() => setAddressOpen(false)}>
          <div className="address-modal" onClick={(event) => event.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <span className="eyebrow">DELIVERY DETAILS</span>
                <h2>Your Address</h2>
              </div>
              <button className="close-button" onClick={() => setAddressOpen(false)}>✕</button>
            </div>

            <form onSubmit={saveAddress} className="address-form">
              <label>
                Full Name
                <input
                  value={customer.name}
                  onChange={(event) => updateCustomer("name", event.target.value)}
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label>
                Mobile Number
                <input
                  value={customer.mobile}
                  onChange={(event) =>
                    updateCustomer("mobile", event.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  inputMode="numeric"
                  maxLength="10"
                  required
                />
              </label>

              <label>
                
                Full Delivery Address
                <textarea
                  value={customer.address}
                  onChange={(event) => updateCustomer("address", event.target.value)}
                  placeholder="House number, street, area, landmark..."
                  rows="3"
                  required
                />
              </label>

              <div className="form-two-columns">
                <label>
                  City
                  <input
                    value={customer.city}
                    onChange={(event) => updateCustomer("city", event.target.value)}
                    placeholder="City"
                    required
                  />
                </label>

                <label>
                  PIN Code
                  <input
                    value={customer.pincode}
                    onChange={(event) =>
                      updateCustomer(
                        "pincode",
                        event.target.value.replace(/\D/g, "").slice(0, 6)
                      )
                    }
                    placeholder="6-digit PIN"
                    inputMode="numeric"
                    maxLength="6"
                    required
                  />
                </label>
              </div>

              <button
                type="button"
                className="location-button"
                onClick={useCurrentLocation}
              >
                📍 Use Current Location
              </button>

              <button type="submit" className="checkout-button">
                Save Delivery Address
              </button>
            </form>
          </div>
        </div>
            )}
  
</div>
  );
}

export default App;


