const mongoose = require('mongoose');
const { Route } = require('../models/Bus');
require('dotenv').config();

const ROUTES = [
  { routeId:'47B', routeName:'Tambaram → Broadway',    startStop:'Tambaram',  endStop:'Broadway',    seatCapacity:60, standingCapacity:40 },
  { routeId:'27C', routeName:'Guindy → Koyambedu',     startStop:'Guindy',    endStop:'Koyambedu',   seatCapacity:55, standingCapacity:35 },
  { routeId:'M70', routeName:'Marina → Central',       startStop:'Marina',    endStop:'Central',     seatCapacity:70, standingCapacity:45 },
  { routeId:'12A', routeName:'Adyar → T Nagar',        startStop:'Adyar',     endStop:'T Nagar',     seatCapacity:50, standingCapacity:30 },
  { routeId:'5C',  routeName:'Velachery → Vadapalani', startStop:'Velachery', endStop:'Vadapalani',  seatCapacity:58, standingCapacity:38 },
  { routeId:'21B', routeName:'Porur → Broadway',       startStop:'Porur',     endStop:'Broadway',    seatCapacity:52, standingCapacity:32 },
  { routeId:'9A',  routeName:'Ambattur → Koyambedu',   startStop:'Ambattur',  endStop:'Koyambedu',   seatCapacity:60, standingCapacity:40 },
  { routeId:'52D', routeName:'Perambur → Egmore',      startStop:'Perambur',  endStop:'Egmore',      seatCapacity:48, standingCapacity:28 },
  { routeId:'17G', routeName:'Avadi → Central',        startStop:'Avadi',     endStop:'Central',     seatCapacity:70, standingCapacity:45 },
  { routeId:'33E', routeName:'Chromepet → Airport',    startStop:'Chromepet', endStop:'Airport',     seatCapacity:55, standingCapacity:36 },
  { routeId:'6F',  routeName:'Palavakkam → Adyar',     startStop:'Palavakkam',endStop:'Adyar',       seatCapacity:44, standingCapacity:25 },
  { routeId:'88R', routeName:'Redhills → T Nagar',     startStop:'Redhills',  endStop:'T Nagar',     seatCapacity:64, standingCapacity:42 },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://admin:smartbus123@localhost:27017/smartbus?authSource=admin');
  await Route.deleteMany({});
  await Route.insertMany(ROUTES);
  console.log('[Seed] Routes inserted:', ROUTES.length);
  mongoose.disconnect();
}

seed().catch(console.error);
