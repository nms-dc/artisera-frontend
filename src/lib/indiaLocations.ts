/** Cities most often entered, grouped by state. Any other city can still be typed in. */
const CITIES_BY_STATE: Record<string, string[]> = {
  'Andaman and Nicobar Islands': ['Port Blair'],
  'Andhra Pradesh': ['Guntur', 'Kakinada', 'Kurnool', 'Nellore', 'Rajahmundry', 'Tirupati', 'Vijayawada', 'Visakhapatnam'],
  'Arunachal Pradesh': ['Itanagar'],
  Assam: ['Dibrugarh', 'Guwahati', 'Jorhat', 'Silchar'],
  Bihar: ['Bhagalpur', 'Gaya', 'Muzaffarpur', 'Patna'],
  Chandigarh: ['Chandigarh'],
  Chhattisgarh: ['Bhilai', 'Bilaspur', 'Raipur'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Silvassa'],
  Delhi: ['Delhi', 'New Delhi'],
  Goa: ['Margao', 'Panaji', 'Vasco da Gama'],
  Gujarat: ['Ahmedabad', 'Bhavnagar', 'Gandhinagar', 'Jamnagar', 'Rajkot', 'Surat', 'Vadodara'],
  Haryana: ['Faridabad', 'Gurugram', 'Hisar', 'Karnal', 'Panipat', 'Rohtak'],
  'Himachal Pradesh': ['Dharamshala', 'Shimla'],
  'Jammu and Kashmir': ['Jammu', 'Srinagar'],
  Jharkhand: ['Bokaro', 'Dhanbad', 'Jamshedpur', 'Ranchi'],
  Karnataka: ['Ballari', 'Belagavi', 'Bengaluru', 'Davanagere', 'Hubballi', 'Mangaluru', 'Mysuru', 'Shivamogga'],
  Kerala: ['Alappuzha', 'Kannur', 'Kochi', 'Kollam', 'Kozhikode', 'Thiruvananthapuram', 'Thrissur'],
  Ladakh: ['Leh'],
  Lakshadweep: ['Kavaratti'],
  'Madhya Pradesh': ['Bhopal', 'Gwalior', 'Indore', 'Jabalpur', 'Ujjain'],
  Maharashtra: ['Amravati', 'Aurangabad', 'Kolhapur', 'Mumbai', 'Nagpur', 'Nashik', 'Navi Mumbai', 'Pune', 'Solapur', 'Thane'],
  Manipur: ['Imphal'],
  Meghalaya: ['Shillong'],
  Mizoram: ['Aizawl'],
  Nagaland: ['Kohima'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Puri', 'Rourkela'],
  Puducherry: ['Puducherry'],
  Punjab: ['Amritsar', 'Jalandhar', 'Ludhiana', 'Patiala'],
  Rajasthan: ['Ajmer', 'Bikaner', 'Jaipur', 'Jodhpur', 'Kota', 'Udaipur'],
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
    'Salem',
    'Thanjavur',
    'Thoothukudi',
    'Tiruchirappalli',
    'Tirunelveli',
    'Tiruppur',
    'Vellore',
  ],
  Telangana: ['Hyderabad', 'Karimnagar', 'Nizamabad', 'Warangal'],
  Tripura: ['Agartala'],
  'Uttar Pradesh': ['Agra', 'Aligarh', 'Bareilly', 'Ghaziabad', 'Gorakhpur', 'Kanpur', 'Lucknow', 'Meerut', 'Moradabad', 'Noida', 'Prayagraj', 'Varanasi'],
  Uttarakhand: ['Dehradun', 'Haldwani', 'Haridwar'],
  'West Bengal': ['Asansol', 'Durgapur', 'Howrah', 'Kolkata', 'Siliguri'],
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

/** State of a known city (matched ignoring case), or undefined for a city that is not in the list. */
export const stateOfCity = (city: string): string | undefined => {
  const c = city.trim().toLowerCase();
  return INDIAN_STATES.find((s) => CITIES_BY_STATE[s].some((x) => x.toLowerCase() === c));
};