/* ---------- Places for people without a Timeline file ----------
   STATES: code, name, then places as "Name,lat,lng,icon" separated by ";". Add a place by adding to the string.
   Icons: m mountain, b beach, f fort, t temple, c city, w wildlife, l lake or waterfall, d desert, h heritage, g greenery */
const STATES=[
['AN','Andaman & Nicobar','Port Blair,11.667,92.736,c;Havelock Island,11.990,92.990,b;Neil Island,11.833,93.047,b;Baratang,12.110,92.785,g;Diglipur,13.267,93.000,b'],
['AP','Andhra Pradesh','Visakhapatnam,17.687,83.218,b;Tirupati,13.629,79.419,t;Araku Valley,18.327,82.876,g;Vijayawada,16.506,80.648,c;Amaravati,16.573,80.357,h;Srisailam,16.074,78.868,t;Gandikota,14.814,78.284,m;Lepakshi,13.804,77.609,t'],
['AR','Arunachal Pradesh','Tawang,27.586,91.859,m;Ziro,27.545,93.820,g;Itanagar,27.084,93.605,c;Bomdila,27.264,92.424,m;Dirang,27.358,92.241,m;Mechuka,28.600,94.126,m;Namdapha,27.495,96.390,w'],
['AS','Assam','Guwahati,26.145,91.736,c;Kaziranga,26.578,93.171,w;Majuli,26.950,94.167,l;Jorhat,26.757,94.203,g;Sivasagar,26.984,94.638,h;Tezpur,26.633,92.800,c;Haflong,25.165,93.017,m;Dibrugarh,27.473,94.912,g'],
['BR','Bihar','Patna,25.594,85.138,c;Bodh Gaya,24.696,84.991,t;Nalanda,25.136,85.444,h;Rajgir,25.028,85.421,m;Vaishali,25.990,85.130,h;Gaya,24.797,85.004,t;Darbhanga,26.152,85.897,c'],
['CH','Chandigarh','Chandigarh,30.734,76.779,c'],
['CG','Chhattisgarh','Raipur,21.251,81.630,c;Jagdalpur,19.074,82.008,g;Chitrakote Falls,19.206,81.700,l;Sirpur,21.345,82.185,t;Bhoramdeo,22.117,81.148,t;Mainpat,22.820,83.290,m;Bilaspur,22.080,82.139,c'],
['DN','Dadra, Daman & Diu','Daman,20.397,72.833,b;Diu,20.714,70.987,b;Silvassa,20.274,73.008,g'],
['DL','Delhi','Delhi,28.614,77.209,c'],
['GA','Goa','Panaji,15.491,73.828,c;Calangute,15.544,73.755,b;Anjuna,15.574,73.741,b;Palolem,15.010,74.023,b;Old Goa,15.503,73.912,h;Dudhsagar Falls,15.314,74.314,l;Arambol,15.687,73.704,b;Margao,15.274,73.958,c'],
['GJ','Gujarat','Ahmedabad,23.023,72.571,c;Rann of Kutch,23.830,69.520,d;Statue of Unity,21.838,73.719,h;Gir,21.124,70.824,w;Somnath,20.888,70.401,t;Dwarka,22.238,68.968,t;Vadodara,22.307,73.181,c;Surat,21.170,72.831,c;Bhuj,23.242,69.667,h;Saputara,20.580,73.747,m'],
['HR','Haryana','Gurugram,28.459,77.027,c;Kurukshetra,29.970,76.878,t;Panipat,29.391,76.964,h;Faridabad,28.408,77.318,c;Panchkula,30.694,76.861,c;Morni Hills,30.690,77.083,m'],
['HP','Himachal Pradesh','Shimla,31.105,77.173,m;Manali,32.243,77.189,m;Dharamshala,32.219,76.323,m;Kasol,32.010,77.315,m;Spiti (Kaza),32.227,78.071,m;Dalhousie,32.539,75.971,m;Kasauli,30.901,76.965,g;Bir Billing,32.043,76.723,m;Kullu,31.958,77.109,l;Jibhi,31.595,77.347,g'],
['JK','Jammu & Kashmir','Srinagar,34.084,74.797,l;Gulmarg,34.048,74.381,m;Pahalgam,34.016,75.315,m;Sonamarg,34.304,75.294,m;Jammu,32.727,74.857,t;Katra,32.992,74.932,t;Patnitop,33.085,75.331,m;Gurez,34.633,74.833,m'],
['JH','Jharkhand','Ranchi,23.344,85.310,l;Deoghar,24.485,86.695,t;Netarhat,23.483,84.267,m;Jamshedpur,22.805,86.203,c;Hazaribagh,23.997,85.362,w;Parasnath,23.963,86.137,t;Dhanbad,23.796,86.430,c'],
['KA','Karnataka','Bengaluru,12.972,77.594,c;Mysuru,12.296,76.639,h;Hampi,15.335,76.460,h;Coorg,12.424,75.739,g;Gokarna,14.543,74.319,b;Chikkamagaluru,13.316,75.772,g;Udupi,13.341,74.742,t;Mangaluru,12.914,74.856,b;Badami,15.919,75.676,h;Jog Falls,14.227,74.812,l'],
['KL','Kerala','Kochi,9.931,76.267,c;Munnar,10.089,77.060,g;Alappuzha,9.498,76.339,l;Wayanad,11.610,76.083,g;Varkala,8.738,76.716,b;Thiruvananthapuram,8.524,76.937,t;Kovalam,8.402,76.979,b;Thekkady,9.603,77.161,w;Kozhikode,11.259,75.780,b;Vagamon,9.686,76.905,m'],
['LA','Ladakh','Leh,34.153,77.577,m;Pangong Lake,33.755,78.640,l;Nubra Valley,34.547,77.560,d;Kargil,34.557,76.126,m;Tso Moriri,32.905,78.310,l;Hanle,32.780,78.965,m;Zanskar,33.469,76.882,m'],
['LD','Lakshadweep','Agatti,10.848,72.191,b;Bangaram,10.942,72.287,b;Kavaratti,10.567,72.642,b;Minicoy,8.283,73.050,b'],
['MP','Madhya Pradesh','Bhopal,23.260,77.413,l;Indore,22.720,75.858,c;Ujjain,23.183,75.777,t;Khajuraho,24.832,79.920,t;Gwalior,26.218,78.183,f;Pachmarhi,22.467,78.433,m;Kanha,22.335,80.611,w;Orchha,25.351,78.640,f;Sanchi,23.479,77.740,h;Jabalpur,23.182,79.986,l;Omkareshwar,22.245,76.151,t;Mandu,22.336,75.398,f'],
['MH','Maharashtra','Mumbai,19.076,72.878,c;Pune,18.520,73.857,c;Lonavala,18.755,73.409,m;Mahabaleshwar,17.924,73.658,m;Nashik,19.998,73.790,t;Ajanta Caves,20.552,75.703,h;Ellora Caves,20.027,75.179,h;Alibaug,18.641,72.872,b;Shirdi,19.766,74.477,t;Tadoba,20.245,79.360,w;Nagpur,21.146,79.088,c;Ratnagiri,16.990,73.312,b'],
['MN','Manipur','Imphal,24.817,93.937,c;Loktak Lake,24.550,93.800,l;Ukhrul,25.117,94.367,m;Moreh,24.247,94.303,c'],
['ML','Meghalaya','Shillong,25.578,91.893,m;Cherrapunji,25.284,91.721,l;Dawki,25.185,92.018,l;Mawlynnong,25.202,91.916,g;Tura,25.514,90.203,m;Nongriat,25.250,91.672,g'],
['MZ','Mizoram','Aizawl,23.727,92.718,m;Champhai,23.456,93.329,m;Lunglei,22.891,92.734,g;Reiek,23.683,92.604,m'],
['NL','Nagaland','Kohima,25.674,94.110,m;Dzukou Valley,25.550,94.080,g;Dimapur,25.906,93.727,c;Mokokchung,26.322,94.516,m;Mon,26.717,95.033,m'],
['OD','Odisha','Bhubaneswar,20.296,85.825,t;Puri,19.813,85.831,b;Konark,19.888,86.095,t;Chilika Lake,19.690,85.190,l;Cuttack,20.463,85.883,c;Gopalpur,19.260,84.905,b;Daringbadi,19.900,84.130,m;Simlipal,21.830,86.350,w'],
['PY','Puducherry','Puducherry,11.934,79.830,b;Auroville,12.007,79.810,g;Karaikal,10.925,79.838,b;Mahe,11.701,75.537,b'],
['PB','Punjab','Amritsar,31.634,74.872,t;Wagah Border,31.605,74.573,h;Ludhiana,30.901,75.857,c;Patiala,30.340,76.387,f;Anandpur Sahib,31.239,76.503,t;Jalandhar,31.326,75.576,c;Bathinda,30.211,74.945,f'],
['RJ','Rajasthan','Jaipur,26.912,75.787,f;Udaipur,24.585,73.712,l;Jodhpur,26.239,73.024,f;Jaisalmer,26.916,70.908,d;Pushkar,26.490,74.551,t;Mount Abu,24.593,72.716,m;Ranthambore,26.017,76.502,w;Ajmer,26.450,74.640,t;Bikaner,28.022,73.312,d;Chittorgarh,24.888,74.627,f;Bundi,25.439,75.637,f;Kota,25.214,75.865,c'],
['SK','Sikkim','Gangtok,27.331,88.614,m;Pelling,27.301,88.239,m;Lachung,27.689,88.743,m;Tsomgo Lake,27.374,88.763,l;Nathula Pass,27.387,88.831,m;Gurudongmar Lake,28.025,88.710,l;Ravangla,27.307,88.364,t;Namchi,27.165,88.364,t'],
['TN','Tamil Nadu','Chennai,13.083,80.270,b;Ooty,11.410,76.695,g;Kodaikanal,10.239,77.489,m;Madurai,9.925,78.120,t;Mahabalipuram,12.627,80.193,h;Rameswaram,9.288,79.313,t;Kanyakumari,8.088,77.539,b;Thanjavur,10.787,79.138,t;Coimbatore,11.017,76.956,c;Yercaud,11.775,78.209,g;Coonoor,11.353,76.796,g'],
['TG','Telangana','Hyderabad,17.385,78.487,c;Warangal,17.969,79.594,f;Ramoji Film City,17.254,78.681,c;Nagarjuna Sagar,16.575,79.312,l;Bhadrachalam,17.669,80.894,t;Yadagirigutta,17.589,78.945,t;Medak,18.045,78.263,h'],
['TR','Tripura','Agartala,23.831,91.287,c;Unakoti,24.317,92.067,h;Neermahal,23.505,91.317,l;Udaipur (Tripura),23.533,91.483,t;Jampui Hills,24.100,92.270,m'],
['UP','Uttar Pradesh','Varanasi,25.318,82.974,t;Agra,27.177,78.008,h;Lucknow,26.847,80.946,c;Ayodhya,26.799,82.205,t;Mathura,27.492,77.674,t;Vrindavan,27.565,77.659,t;Prayagraj,25.436,81.846,t;Noida,28.535,77.391,c;Sarnath,25.376,83.023,h;Jhansi,25.449,78.569,f;Kanpur,26.450,80.332,c;Chitrakoot,25.179,80.865,t'],
['UK','Uttarakhand','Rishikesh,30.087,78.268,l;Haridwar,29.946,78.164,t;Mussoorie,30.460,78.066,m;Nainital,29.392,79.454,l;Dehradun,30.317,78.032,c;Jim Corbett,29.530,78.775,w;Kedarnath,30.735,79.067,t;Badrinath,30.744,79.493,t;Auli,30.529,79.570,m;Valley of Flowers,30.728,79.605,g;Chopta,30.485,79.200,m;Almora,29.597,79.659,m'],
['WB','West Bengal','Kolkata,22.573,88.364,c;Darjeeling,27.041,88.263,g;Kalimpong,27.060,88.470,m;Sundarbans,21.950,88.900,w;Digha,21.627,87.509,b;Shantiniketan,23.680,87.680,g;Siliguri,26.727,88.395,c;Bishnupur,23.075,87.320,t;Mandarmani,21.664,87.705,b']
].map(([code,name,s],i)=>({code,name,hue:Math.round(i*137.5%360),places:s.split(';').map(r=>{const[n,a,b,ic]=r.split(',');return{id:code+':'+n,name:n,lat:+a,lng:+b,ic,st:code,cc:'IN',region:name}})}));

// Popular trips outside India: "Name,country code,lat,lng,icon". Any other city can be found with the search box.
const ABROAD=`Dubai,AE,25.205,55.271,c;Abu Dhabi,AE,24.454,54.377,c;Bangkok,TH,13.756,100.502,t;Phuket,TH,7.880,98.392,b;Krabi,TH,8.086,98.906,b;Singapore,SG,1.352,103.820,c;Bali,ID,-8.409,115.189,b;Kuala Lumpur,MY,3.139,101.687,c;Kathmandu,NP,27.717,85.324,t;Pokhara,NP,28.210,83.986,l;Paro,BT,27.431,89.416,m;Thimphu,BT,27.472,89.639,m;Colombo,LK,6.927,79.861,c;Ella,LK,6.867,81.047,g;Malé,MV,4.175,73.509,b;Hanoi,VN,21.028,105.834,c;Da Nang,VN,16.054,108.202,b;Tokyo,JP,35.677,139.650,c;Kyoto,JP,35.012,135.768,t;Seoul,KR,37.567,126.978,c;Hong Kong,HK,22.319,114.169,c;Istanbul,TR,41.008,28.978,h;Cappadocia,TR,38.643,34.829,d;Baku,AZ,40.409,49.867,c;Tbilisi,GE,41.715,44.827,c;Almaty,KZ,43.222,76.851,m;Paris,FR,48.857,2.352,h;London,GB,51.507,-0.128,c;Rome,IT,41.903,12.496,h;Venice,IT,45.441,12.316,l;Zurich,CH,47.377,8.542,l;Interlaken,CH,46.686,7.863,m;Amsterdam,NL,52.368,4.904,l;Barcelona,ES,41.385,2.173,b;Prague,CZ,50.076,14.438,h;Santorini,GR,36.393,25.461,b;New York,US,40.713,-74.006,c;San Francisco,US,37.775,-122.419,c;Toronto,CA,43.653,-79.383,c;Sydney,AU,-33.869,151.209,b;Melbourne,AU,-37.814,144.963,c;Cairo,EG,30.044,31.236,d;Cape Town,ZA,-33.925,18.424,b;Mauritius,MU,-20.348,57.552,b`
  .split(';').map(r=>{const[n,cc,a,b,ic]=r.split(',');return{id:'x:'+n,name:n,lat:+a,lng:+b,ic,cc,abroad:true}});

const PLACE_ICONS={
  m:'M2.5 19 9 7.5l4 6.5 2.5-3.5L21.5 19ZM7.3 10.6l1.8 1.4 1.7-1.4',
  b:'M12 21V10M4 11a8 8 0 0 1 16 0ZM12 3v-.5M9 11c0-4 1.5-7 3-8 1.500 1 3 4 3 8M5 21h14',
  f:'M4 20V8h3v2h3V8h4v2h3V8h3v12ZM10 20v-4a2 2 0 0 1 4 0v4M12 8V3l4 1.500-4 1.500',
  t:'M12 2.500v3M7.500 11 12 5.500l4.500 5.500M6 15.500 7.500 11h9l1.500 4.500M4.500 20.500V15.500h15v5ZM10 20.500V18h4v2.500',
  c:'M4 20.500V10h6v10.500M10 20.500V4h7v16.500M17 11h3v9.500M2.500 20.500h19M13 8h1M13 12h1M13 16h1M6.500 13.500h1M6.500 17h1',
  w:'M12 12c-3 0-5.500 3-5.500 5.300C6.500 19 7.700 20 9.200 20c1.100 0 1.800-.5 2.800-.5s1.700.5 2.800.5c1.500 0 2.700-1 2.700-2.700C17.500 15 15 12 12 12ZM5 9.500v1.500M9 5v2M15 5v2M19 9.500v1.500',
  l:'M12 3c3 4 5 6.300 5 9a5 5 0 0 1-10 0c0-2.700 2-5 5-9ZM3 20.500c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0',
  d:'M2.500 19.500c4-6 7-7 10-3 2-3 5-3 9 3ZM17 8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5',
  h:'M3.500 20.500h17M5 20.500V13h14v7.500M7.500 13a4.500 4.500 0 0 1 9 0M12 8.500V5M3.500 20.500V9M20.500 20.500V9M10 20.500V18a2 2 0 0 1 4 0v2.500',
  g:'M5 19C4 10 10 4.500 20 4.500 20 14.500 14 20 5 19ZM5 19c3-5 6-7.500 10-9.500',
  p:'M12 21.500c5-5.500 7-8.700 7-12a7 7 0 0 0-14 0c0 3.300 2 6.500 7 12ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5'
};
const placeIcon=k=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PLACE_ICONS[k]||PLACE_ICONS.p}"/></svg>`;

/* Well-known spots inside big cities: 'STATE:City': "Name,lat,lng,icon;…". They appear in the trip builder once the city
   is picked, and give names to stops inside a city from a Timeline file. */
const SPOTS=Object.entries({
'DL:Delhi':'India Gate,28.6129,77.2295,h;Red Fort,28.6562,77.2410,f;Qutub Minar,28.5245,77.1855,h;Lotus Temple,28.5535,77.2588,t;Humayun’s Tomb,28.5933,77.2507,h;Connaught Place,28.6315,77.2167,c;Chandni Chowk,28.6506,77.2303,c;Hauz Khas,28.5535,77.1945,l;Akshardham,28.6127,77.2773,t;Lodhi Garden,28.5931,77.2197,g;Sarojini Nagar,28.5775,77.1969,c;Dilli Haat,28.5733,77.2075,c',
'MH:Mumbai':'Gateway of India,18.9220,72.8347,h;Marine Drive,18.9440,72.8230,b;Bandra,19.0544,72.8330,c;Juhu Beach,19.0990,72.8265,b;Siddhivinayak Temple,19.0169,72.8304,t;Haji Ali,18.9827,72.8089,t;CST Station,18.9398,72.8355,h;Powai Lake,19.1270,72.9050,l;Worli Sea Face,19.0090,72.8150,b;Sanjay Gandhi National Park,19.2288,72.9182,w;Elephanta Caves,18.9633,72.9315,h',
'MH:Pune':'Shaniwar Wada,18.5195,73.8553,f;Aga Khan Palace,18.5524,73.9015,h;Sinhagad Fort,18.3663,73.7559,f;Koregaon Park,18.5362,73.8940,c;FC Road,18.5230,73.8410,c;Dagdusheth Temple,18.5164,73.8561,t',
'KA:Bengaluru':'Lalbagh,12.9507,77.5848,g;Cubbon Park,12.9763,77.5929,g;Bangalore Palace,12.9988,77.5921,h;Koramangala,12.9352,77.6245,c;Indiranagar,12.9719,77.6412,c;MG Road,12.9756,77.6068,c;Whitefield,12.9698,77.7500,c;ISKCON Temple,13.0098,77.5511,t;Bannerghatta,12.8003,77.5773,w;Nandi Hills,13.3702,77.6835,m',
'TG:Hyderabad':'Charminar,17.3616,78.4747,h;Golconda Fort,17.3833,78.4011,f;Hussain Sagar,17.4239,78.4738,l;Banjara Hills,17.4126,78.4392,c;HITEC City,17.4435,78.3772,c;Salar Jung Museum,17.3713,78.4804,h;Birla Mandir,17.4062,78.4691,t',
'TN:Chennai':'Marina Beach,13.0500,80.2824,b;Kapaleeshwarar Temple,13.0337,80.2699,t;T. Nagar,13.0418,80.2341,c;Elliot’s Beach,13.0003,80.2718,b;Fort St. George,13.0797,80.2870,f;Guindy National Park,13.0060,80.2330,w',
'WB:Kolkata':'Victoria Memorial,22.5448,88.3426,h;Howrah Bridge,22.5851,88.3468,h;Park Street,22.5535,88.3520,c;Dakshineswar Temple,22.6550,88.3575,t;Kalighat Temple,22.5203,88.3423,t;Eco Park,22.6030,88.4670,g;Belur Math,22.6325,88.3560,t;Science City,22.5402,88.3960,c',
'RJ:Jaipur':'Hawa Mahal,26.9239,75.8267,h;Amber Fort,26.9855,75.8513,f;City Palace,26.9258,75.8237,h;Jal Mahal,26.9535,75.8462,l;Nahargarh Fort,26.9373,75.8155,f;Albert Hall Museum,26.9117,75.8195,h;Patrika Gate,26.8407,75.8000,h',
'RJ:Udaipur':'Lake Pichola,24.5720,73.6790,l;Sajjangarh,24.5930,73.6390,f;Fateh Sagar Lake,24.6010,73.6740,l;Saheliyon Ki Bari,24.6033,73.6863,g',
'GJ:Ahmedabad':'Sabarmati Ashram,23.0608,72.5805,h;Riverfront,23.0300,72.5760,l;Kankaria Lake,23.0063,72.6011,l;Adalaj Stepwell,23.1667,72.5802,h;Manek Chowk,23.0237,72.5890,c',
'UP:Lucknow':'Bara Imambara,26.8690,80.9128,h;Hazratganj,26.8500,80.9460,c;Ambedkar Park,26.8483,80.9750,h;Rumi Darwaza,26.8706,80.9120,h',
'UP:Varanasi':'Dashashwamedh Ghat,25.3069,83.0104,t;Kashi Vishwanath Temple,25.3109,83.0107,t;Assi Ghat,25.2886,83.0067,t;BHU,25.2677,82.9913,c',
'UP:Agra':'Taj Mahal,27.1751,78.0421,h;Agra Fort,27.1795,78.0211,f;Mehtab Bagh,27.1800,78.0421,g;Fatehpur Sikri,27.0940,77.6680,h',
'KL:Kochi':'Fort Kochi,9.9658,76.2421,b;Marine Drive (Kochi),9.9790,76.2760,l;Mattancherry Palace,9.9583,76.2594,h;Cherai Beach,10.1416,76.1783,b;Lulu Mall,10.0271,76.3080,c',
'PB:Amritsar':'Golden Temple,31.6200,74.8765,t;Jallianwala Bagh,31.6206,74.8801,h;Gobindgarh Fort,31.6277,74.8609,f'
}).flatMap(([city,s])=>s.split(';').map(r=>{const[n,a,b,ic]=r.split(',');return{id:city+'/'+n,name:n,lat:+a,lng:+b,ic,st:city.slice(0,2),cc:'IN',region:city.slice(3),city}}));
