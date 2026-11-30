/** Cities most often entered, grouped by state. Any other city can still be typed in. */
const CITIES_BY_STATE: Record<string, string[]> = {
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Andhra Pradesh': ['Guntur', 'Kakinada', 'Kurnool', 'Nellore', 'Rajahmundry', 'Tirupati', 'Vijayawada', 'Visakhapatnam', 'Vizianagaram'],
  'Arunachal Pradesh': ['Itanagar'],
  Assam: ['Dibrugarh', 'Guwahati', 'Jorhat', 'Silchar', 'Tezpur'],
  Bihar: ['Bhagalpur', 'Gaya', 'Muzaffarpur', 'Patna'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Bhilai', 'Bilaspur', 'Raipur'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Silvassa'],
  Delhi: ['Delhi', 'New Delhi'],
  Goa: ['Goa', 'Margao', 'Panaji', 'Porvorim', 'Vasco da Gama'],
  Gujarat: ['Ahmedabad', 'Bardoli', 'Bhavnagar', 'Gandhinagar', 'Gondal', 'Jamnagar', 'Rajkot', 'Surat', 'Vadodara', 'Valsad'],
  Haryana: ['Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Palwal', 'Panchkula', 'Panipat', 'Rohtak'],
  'Himachal Pradesh': ['Dharamshala', 'Shimla', 'Solan'],
  'Jammu and Kashmir': ['Jammu', 'Srinagar'],
  Jharkhand: ['Bokaro', 'Dhanbad', 'Jamshedpur', 'Ranchi'],
  Karnataka: ['Ballari', 'Belagavi', 'Bengaluru', 'Davanagere', 'Hubballi', 'Mangaluru', 'Mysuru', 'Shivamogga'],
  Kerala: ['Alappuzha', 'Ernakulam', 'Kannur', 'Kochi', 'Kollam', 'Kottayam', 'Kozhikode', 'Shoranur', 'Thiruvananthapuram', 'Thrissur'],
  Ladakh: ['Leh'],
  Lakshadweep: ['Kavaratti'],
  'Madhya Pradesh': ['Bhopal', 'Gwalior', 'Indore', 'Jabalpur', 'Shahdol', 'Ujjain'],
  Maharashtra: ['Akola', 'Amravati', 'Aurangabad', 'Baramati', 'Jalna', 'Kolhapur', 'Mumbai', 'Nagpur', 'Nashik', 'Navi Mumbai', 'Pune', 'Ratnagiri', 'Sangli', 'Solapur', 'Thane'],
  Manipur: ['Imphal'],
  Meghalaya: ['Shillong'],
  Mizoram: ['Aizawl'],
  Nagaland: ['Kohima'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela'],
  Puducherry: ['Puducherry'],
  Punjab: ['Amritsar', 'Jalandhar', 'Ludhiana', 'Mohali', 'Patiala'],
  Rajasthan: ['Ajmer', 'Bikaner', 'Jaipur', 'Jodhpur', 'Kota', 'Mount Abu', 'Udaipur'],
  Sikkim: ['Gangtok'],
  'Tamil Nadu': [
    'Chennai',
    'Coimbatore',
    'Cuddalore',
    'Dindigul',
    'Erode',
    'Hosur',
    'Kanchipuram',
    'Karur',
    'Krishnagiri',
    'Madurai',
    'Nagercoil',
    'Pollachi',
    'Salem',
    'Thanjavur',
    'Thoothukudi',
    'Tiruchirappalli',
    'Tirunelveli',
    'Tiruppur',
    'Vellore',
    'Villupuram',
  ],
  Telangana: ['Hyderabad', 'Karimnagar', 'Nizamabad', 'Secunderabad', 'Warangal'],
  Tripura: ['Agartala'],
  'Uttar Pradesh': [
    'Agra',
    'Aligarh',
    'Bareilly',
    'Ghaziabad',
    'Gorakhpur',
    'Greater Noida',
    'Kanpur',
    'Lucknow',
    'Meerut',
    'Moradabad',
    'Noida',
    'Prayagraj',
    'Unnao',
    'Varanasi',
  ],
  Uttarakhand: ['Dehradun', 'Haldwani', 'Haridwar', 'Kashipur'],
  'West Bengal': ['Asansol', 'Durgapur', 'Haldia', 'Howrah', 'Kolkata', 'Siliguri'],
};

/** Short codes people (and older records) use for a state. */
const STATE_CODES: Record<string, string> = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CG: 'Chhattisgarh',
  DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DH: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir',
  JH: 'Jharkhand',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MP: 'Madhya Pradesh',
  MH: 'Maharashtra',
  MN: 'Manipur',
  ML: 'Meghalaya',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha',
  PY: 'Puducherry',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TS: 'Telangana',
  TG: 'Telangana',
  TR: 'Tripura',
  UP: 'Uttar Pradesh',
  UK: 'Uttarakhand',
  UT: 'Uttarakhand',
  WB: 'West Bengal',
};

export const INDIAN_STATES = Object.keys(CITIES_BY_STATE).sort();
export const INDIAN_CITIES = Object.values(CITIES_BY_STATE).flat().sort();

/** Full state name for a typed name or short code ("TN" gives "Tamil Nadu"), or undefined when it is not an Indian state. */
export const normalizeState = (value: string): string | undefined => {
  const v = value.trim().toLowerCase();
  return INDIAN_STATES.find((s) => s.toLowerCase() === v) ?? STATE_CODES[v.toUpperCase()];
};

/** Cities of the chosen state; every city when no (known) state is chosen. */
export const citiesOfState = (state: string): string[] => {
  const name = normalizeState(state);
  return name ? CITIES_BY_STATE[name] : INDIAN_CITIES;
};

/** Other spellings and former names people type (and the client data uses) for a listed city. Keys are lower case. */
const CITY_ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru',
  banaras: 'Varanasi',
  baroda: 'Vadodara',
  belgaum: 'Belagavi',
  benares: 'Varanasi',
  bhubaneshwar: 'Bhubaneswar',
  bombay: 'Mumbai',
  calcutta: 'Kolkata',
  calicut: 'Kozhikode',
  cochin: 'Kochi',
  gurgaon: 'Gurugram',
  hubli: 'Hubballi',
  kohlapur: 'Kolhapur',
  madras: 'Chennai',
  mangalore: 'Mangaluru',
  mysore: 'Mysuru',
  nasik: 'Nashik',
  allahabad: 'Prayagraj',
  panjim: 'Panaji',
  pondicherry: 'Puducherry',
  poona: 'Pune',
  tiruchirapalli: 'Tiruchirappalli',
  trichy: 'Tiruchirappalli',
  trivandrum: 'Thiruvananthapuram',
  tuticorin: 'Thoothukudi',
  vijaywada: 'Vijayawada',
  vishakhapatnam: 'Visakhapatnam',
  vizag: 'Visakhapatnam',
};

/** The listed name of a city typed under its current or an older spelling, or undefined when it is not in the list. */
export const canonicalCity = (value: string): string | undefined => {
  const v = value.trim().toLowerCase();
  return INDIAN_CITIES.find((c) => c.toLowerCase() === v) ?? CITY_ALIASES[v];
};

/** Other names of a listed city, so typing "Bangalore" finds Bengaluru. */
export const cityAliasesOf = (city: string): string[] => Object.keys(CITY_ALIASES).filter((a) => CITY_ALIASES[a] === city);

/** State of a known city (any spelling in the list above), or undefined for a city that is not in the list. */
export const stateOfCity = (city: string): string | undefined => {
  const name = canonicalCity(city);
  return name ? INDIAN_STATES.find((s) => CITIES_BY_STATE[s].includes(name)) : undefined;
};