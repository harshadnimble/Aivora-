import { Industry } from '../../../components/trendradar/types/index';

export const INITIAL_INDUSTRIES: Industry[] = [
  {
    id: 'ai',
    name: 'Artificial Intelligence',
    slug: 'artificial-intelligence',
    description: 'Foundational models, agentic systems, AI chips, machine learning research, and robotics.',
    icon: 'Cpu',
    subcategories: ['LLMs & Generative AI', 'AI Hardware & Chips', 'Autonomous Agents', 'Computer Vision', 'Enterprise AI']
  },
  {
    id: 'tech_software',
    name: 'Technology & Software',
    slug: 'technology-software',
    description: 'Cloud computing, developer tooling, enterprise software, open-source, and IT infrastructure.',
    icon: 'Code2',
    subcategories: ['Cloud Platforms', 'DevTools & CI/CD', 'Open Source', 'SaaS', 'Mobile Ecosystems']
  },
  {
    id: 'business_economy',
    name: 'Business & Economy',
    slug: 'business-economy',
    description: 'Macroeconomics, central bank monetary policy, corporate earnings, trade, and GDP trends.',
    icon: 'Briefcase',
    subcategories: ['Macroeconomics', 'Supply Chain', 'Trade Policy', 'Corporate Earnings', 'Inflation & Rates']
  },
  {
    id: 'startups_vc',
    name: 'Startups & Venture Capital',
    slug: 'startups-venture-capital',
    description: 'Early-stage funding, angel investing, seed rounds, unicorns, accelerators, and M&A.',
    icon: 'Rocket',
    subcategories: ['Seed & Series A', 'Unicorns', 'VC Fund Closes', 'Accelerators', 'Tech Exits']
  },
  {
    id: 'finance_markets',
    name: 'Finance & Stock Markets',
    slug: 'finance-stock-markets',
    description: 'Equities, NSE/BSE, Wall Street, bonds, forex, commodities, fintech, and digital assets.',
    icon: 'TrendingUp',
    subcategories: ['Stock Exchanges', 'Banking & Fintech', 'Bonds & Yields', 'Commodities', 'Wealth Tech']
  },
  {
    id: 'marketing_advertising',
    name: 'Marketing & Advertising',
    slug: 'marketing-advertising',
    description: 'Digital media, performance marketing, brand strategy, programmatic ad-tech, and creator economy.',
    icon: 'Megaphone',
    subcategories: ['Performance Marketing', 'Creator Economy', 'AdTech', 'Brand Strategy', 'Social Media Algorithms']
  },
  {
    id: 'design_motion',
    name: 'Graphic Design & Motion',
    slug: 'graphic-design-motion',
    description: 'Visual identity, UI/UX, typography, 3D motion graphics, brand systems, and creative tools.',
    icon: 'Palette',
    subcategories: ['UI/UX Design', '3D Motion Design', 'Brand Systems', 'Typography', 'Generative Creative Tools']
  },
  {
    id: 'ecommerce_retail',
    name: 'E-commerce & Retail',
    slug: 'ecommerce-retail',
    description: 'Direct-to-consumer, quick commerce, retail tech, omnichannel shopping, and fulfillment networks.',
    icon: 'ShoppingBag',
    subcategories: ['Quick Commerce', 'DTC Brands', 'Logistics & Warehousing', 'Omnichannel Retail', 'Payment Gateways']
  },
  {
    id: 'automotive_ev',
    name: 'Automotive & EVs',
    slug: 'automotive-electric-vehicles',
    description: 'Electric mobility, battery tech, autonomous driving, legacy automakers, and commercial fleets.',
    icon: 'Car',
    subcategories: ['Electric Vehicles', 'Battery Tech', 'Autonomous Driving', 'Charging Infrastructure', 'Commercial Fleets']
  },
  {
    id: 'real_estate_construction',
    name: 'Real Estate & Construction',
    slug: 'real-estate-construction',
    description: 'Commercial real estate, residential housing, PropTech, urban infrastructure, and green building.',
    icon: 'Building2',
    subcategories: ['Commercial Property', 'Residential Markets', 'PropTech', 'Urban Infrastructure', 'Modular Construction']
  },
  {
    id: 'sports',
    name: 'Sports',
    slug: 'sports',
    description: 'Cricket, football, Olympics, Formula 1, sports business, broadcasting rights, and athlete tech.',
    icon: 'Trophy',
    subcategories: ['Cricket (IPL/ICC)', 'Global Football', 'Motorsports & F1', 'Sports Analytics', 'Media Rights']
  },
  {
    id: 'entertainment_media',
    name: 'Entertainment & Media',
    slug: 'entertainment-media',
    description: 'Cinema, streaming wars, music industry, digital publishing, box office records, and podcasting.',
    icon: 'Film',
    subcategories: ['OTT & Streaming', 'Cinema & Box Office', 'Music Industry', 'Podcasting', 'Celebrity & Talent']
  },
  {
    id: 'healthcare',
    name: 'Healthcare & Pharma',
    slug: 'healthcare',
    description: 'Biotechnology, pharmaceuticals, medical devices, clinical trials, telemedicine, and health policy.',
    icon: 'Activity',
    subcategories: ['Biotech & Gene Therapy', 'Pharma & Vaccines', 'Digital Health', 'Medical Devices', 'Public Health']
  },
  {
    id: 'education',
    name: 'Education & EdTech',
    slug: 'education-edtech',
    description: 'Higher education, skill development, digital learning platforms, exam tech, and universities.',
    icon: 'GraduationCap',
    subcategories: ['EdTech Platforms', 'Higher Education', 'Vocational Upskilling', 'AI in Classrooms', 'K-12 Tech']
  },
  {
    id: 'gaming',
    name: 'Gaming & Esports',
    slug: 'gaming-esports',
    description: 'Console and PC releases, mobile gaming studios, esports tournaments, game engines, and VR.',
    icon: 'Gamepad2',
    subcategories: ['Esports Tournaments', 'Game Engines (Unreal/Unity)', 'Console & PC', 'Mobile Gaming', 'Cloud Gaming']
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    slug: 'cybersecurity',
    description: 'Threat intelligence, zero trust, ransomware defense, cloud security posture, and compliance.',
    icon: 'ShieldCheck',
    subcategories: ['Threat Intelligence', 'Zero Trust Architecture', 'Cloud Security', 'Ransomware', 'Privacy Regulation']
  },
  {
    id: 'climate_energy',
    name: 'Climate & Renewable Energy',
    slug: 'climate-renewable-energy',
    description: 'Solar, wind power, green hydrogen, carbon capture, grid modernization, and sustainability goals.',
    icon: 'Leaf',
    subcategories: ['Solar & Wind', 'Green Hydrogen', 'Carbon Capture', 'Grid Modernization', 'ESG & Climate Tech']
  },
  {
    id: 'science_research',
    name: 'Science & Research',
    slug: 'science-research',
    description: 'Space exploration, quantum computing, physics discoveries, materials science, and deep tech.',
    icon: 'Atom',
    subcategories: ['Space Exploration (ISRO/NASA)', 'Quantum Computing', 'Materials Science', 'Nuclear Fusion', 'Neuroscience']
  },
  {
    id: 'travel_hospitality',
    name: 'Travel & Hospitality',
    slug: 'travel-hospitality',
    description: 'Aviation, hotels, tourism trends, travel tech, digital nomadism, and railway modernisation.',
    icon: 'Compass',
    subcategories: ['Commercial Aviation', 'Hotel Chains', 'Travel Tech & Booking', 'Eco Tourism', 'Business Travel']
  },
  {
    id: 'government_policy',
    name: 'Government & Public Policy',
    slug: 'government-public-policy',
    description: 'Regulatory frameworks, national tech initiatives, legislative developments, digital public infrastructure.',
    icon: 'Landmark',
    subcategories: ['Digital Public Infrastructure (DPI)', 'AI Regulation', 'Foreign Policy', 'Data Privacy Laws', 'Budget & Taxation']
  }
];
