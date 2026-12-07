(function () {
  "use strict";

  // Illustrative kg CO₂e. Food factors use typical portions (a pizza slice,
  // 200 mL of milk, a 500 mL beer, a 150 mL glass of wine, and a slice of bread).
  // Mixed dishes use representative ingredients and portions based on Poore &
  // Nemecek (2018), https://doi.org/10.1126/science.aaq0216. Beer uses the
  // packaging scenarios in Amienyo & Azapagic (2016):
  // https://doi.org/10.1007/s11367-016-1028-6
  // The boxed-wine swap draws on the packaging LCA by Ferrara & De Feo:
  // https://doi.org/10.1016/j.jclepro.2020.120888
  // Travel and electricity draw on UK DESNZ conversion factors (ferry assumes
  // a passenger travelling with a car):
  // https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting
  // E-bike and e-scooter use rounded ITF lifecycle estimates for private
  // vehicles. Their pedal-bike swap includes lifecycle emissions.
  // https://www.itf-oecd.org/greener-micromobility
  // Home energy uses estimated appliance power or cycle consumption and a
  // representative grid factor. The new appliance estimates use roughly
  // 0.25 kg CO₂e/kWh, a 1.8 kW oven, a 2.9 kW kettle, a 1.2 kW microwave,
  // a 60 W laptop and 2.8 kWh per dryer load. Laptop/WFH covers only the device.
  // See US DOE's wattage examples and ENERGY STAR's dryer scoping report:
  // https://www1.eere.energy.gov/education/pdfs/efficiency_energyinhome.pdf
  // https://www.energystar.gov/sites/default/files/asset/document/ENERGY_STAR_Scoping_Report_Residential_Clothes_Dryers.pdf
  // Video call uses an illustrative low-end video-on estimate and an
  // audio-only swap from Obringer et al. (2021):
  // https://doi.org/10.1016/j.resconrec.2020.105389
  // Food delivery counts the trip, based on the London case study's car and
  // bicycle scenarios. Parcel delivery counts delivery traffic, based on
  // Fraunhofer ISI's OENO door and pickup scenarios.
  // https://eprints.lancs.ac.uk/148600/1/Cities_paper_Meal_deliveries_FINAL_EDITED_full_paper.pdf
  // https://bevh.org/en/daten-studien/oeno-untersuchungen-zur-oekologischen-nachhaltigkeit-des-onlinehandels-in-deutschland/executive-summary-and-political-recommendations-english
  // Product estimates draw on EEA textiles analysis, Levi Strauss's 501 jeans
  // life-cycle assessment, and US EPA WARM estimates for PET packaging:
  // https://www.eea.europa.eu/en/topics/in-depth/textiles
  // https://www.levistrauss.com/wp-content/uploads/2015/03/Full-LCA-Results-Deck-FINAL.pdf
  // https://www.epa.gov/system/files/documents/2023-12/warm_containers_packaging_and_non-durable_goods_materials_v16_dec.pdf
  // Swap rates use the same units as their activities and assume comparable use.
  // Standalone walking and cycling are treated as zero operational emissions.

  // Approximate daily lifestyle benchmark for 2030, 2,300 kg / 365 days.
  // SEI's 1.5°C-consistent global per-person benchmark is reported in CO₂.
  // The app uses that scale as a reference for its illustrative CO₂e totals.
  // https://www.sei.org/wp-content/uploads/2022/01/emissions-inequality-2030.pdf#page=5
  const dailyBudgetKg = 6.3;

  function activity(label, keywords, unit, rate, alternative = null, defaultQty = 1) {
    return {
      label,
      pattern: new RegExp("\\b(?:" + keywords + ")\\b", "i"),
      unit,
      rate,
      alternative,
      defaultQty
    };
  }

  const car = activity("Car", "car(?: rides?| trips?)?|cars", "km", 0.17, ["Bus", 0.1], 10);
  const activities = [
    activity("Beef burger", "beef burgers?|hamburgers?|cheeseburgers?|burgers?", "portion", 5.5, ["Vegan meal", 0.6]),
    activity("Chicken", "chicken(?: breasts?)?|poultry", "portion", 1.2, ["Lentils", 0.15]),
    activity("Pork", "pork(?: chops?)?|bacon|ham", "portion", 1.8, ["Chicken", 1.2]),
    activity("Fish", "fish(?:es)?|salmon|tuna|cod", "portion", 1.1, ["Lentils", 0.15]),
    activity("Cheese", "cheeses?|cheddar|mozzarella", "portion", 0.7, ["Hummus", 0.12]),
    activity("Eggs", "eggs?|omelet(?:te)?s?", "portion", 0.45, ["Tofu scramble", 0.2]),
    activity("Rice", "rice", "portion", 0.32, ["Pasta", 0.18]),
    activity("Pasta", "pastas?|spaghetti|macaroni", "portion", 0.18, ["Potatoes", 0.08]),
    activity("Vegan meal", "vegan meals?|veggie burgers?|plant[- ]based meals?", "portion", 0.6, ["Lentil stew", 0.3]),
    activity("Coffee", "coffee(?:s)?|americanos?|espressos?|cold brews?", "portion", 0.25, ["Tea", 0.05]),
    activity("Latte", "latte(?:s)?|cappuccinos?|flat whites?", "portion", 0.65, ["Oat latte", 0.3]),
    activity("Avocado", "avocado(?:es|s)?|guacamole", "portion", 0.2, ["Pea spread", 0.07]),
    activity("Chocolate", "chocolate(?: bars?)?|chocolates?", "portion", 0.55, ["Oat cookie", 0.12]),
    activity("Oat latte", "oat(?: milk)? lattes?", "portion", 0.3, ["Coffee", 0.25]),
    activity("Tea", "teas?", "portion", 0.05, ["Brew with less hot water", 0.03]),
    activity("Lentils", "lentils?|dahl|dal", "portion", 0.15, ["Batch-cooked lentils", 0.12]),
    activity("Pizza", "(?:(?:cheese|chicken|pepperoni|margherita) )?pizzas?(?: slices?)?", "slice", 0.9, ["Vegetable pizza with less cheese", 0.45]),
    activity("Sandwich", "(?:(?:cheese|chicken|ham|tuna|egg|turkey) )?sandwich(?:es)?|subs?", "portion", 0.7, ["Hummus and vegetable sandwich", 0.25]),
    activity("Milk", "cow'?s? milk|dairy milk|milk(?: glasses?)?", "glass", 0.65, ["Oat milk", 0.2]),
    activity("Beer", "beers?|lagers?|ales?|ip(?:a|as)", "serving", 0.35, ["Choose beer in a steel can", 0.25]),
    activity("Wine", "(?:(?:red|white|sparkling) )?wines?", "glass", 0.25, ["Choose boxed wine", 0.17]),
    activity("Bread / toast", "bread|toast(?:ed bread)?", "slice", 0.06, ["Freeze bread to avoid waste", 0.04]),
    activity("Fries", "(?:french )?fries|potato chips|chips", "portion", 0.25, ["Boiled potatoes", 0.08]),
    activity("Salad", "(?:(?:chicken|tuna|caesar|side) )?salads?", "portion", 0.45, ["Seasonal vegetable salad", 0.2]),

    car,
    activity("Electric car", "electric[- ](?:cars?|vehicles?)|evs?", "km", 0.05, ["Train", 0.04], 10),
    activity("Bus", "bus(?:es|ses)?|coaches|coach", "km", 0.1, ["Train", 0.04], 10),
    activity("Train", "trains?|rail|subways?|metros?", "km", 0.04, ["Bike where practical", 0], 10),
    activity("Plane", "planes?|airplanes?|aeroplanes?|flights?|fly(?:ing)?|flew", "km", 0.25, ["Train", 0.04], 500),
    activity("Motorbike", "motorbikes?|motorcycles?|mopeds?", "km", 0.11, ["Train", 0.04], 10),
    activity("E-bike", "e[- ]?bikes?|electric (?:bikes?|bicycles?)", "km", 0.03, ["Use a pedal bike", 0.015], 5),
    activity("E-scooter", "e[- ]?scooters?|electric (?:kick[- ])?scooters?", "km", 0.04, ["Use a pedal bike", 0.015], 3),
    activity("Taxi", "taxis?|ubers?|lyft|cabs?|ride[- ]?(?:shares?|hailing)", "km", 0.21, ["Bus", 0.1], 10),
    activity("Ferry", "ferr(?:y|ies)", "km", 0.12, ["Take the ferry as a foot passenger", 0.02], 20),
    activity("Bike", "bikes?|bicycles?|biking|cycling|cycled", "km", 0, null, 3),
    activity("Walk", "walk(?:s|ing|ed)?|on foot", "km", 0, null, 1),

    activity("Shower", "shower(?:s|ing|ed)?", "min", 0.075, ["Low-flow shower", 0.05], 8),
    activity("Streaming", "netflix|stream(?:s|ing|ed)?|youtube", "hour", 0.06, ["Stream on a smaller screen", 0.025]),
    activity("Gaming", "gaming|video games?|played games", "hour", 0.12, ["Game on a lower-power device", 0.05]),
    activity("AC", "a\\.?c\\.?|air[- ]condition(?:ers?|ing)", "hour", 0.45, ["Use a fan", 0.04]),
    activity("Heating", "heating|heaters?|radiators?", "hour", 0.6, ["Lower the thermostat", 0.48]),
    activity("Laundry load", "laundry(?: loads?)?|loads? of laundry|washing machine(?: loads?)?", "load", 0.5, ["Cold wash and air dry", 0.15]),
    activity("Dishwasher", "dishwashers?(?: loads?| cycles?)?", "cycle", 0.4, ["Use the eco cycle", 0.25]),
    activity("Tumble dryer", "tumble[- ](?:dry(?:ers?|ing)?|dried)|(?:clothes )?dryers?(?: loads?| cycles?)?", "load", 0.7, ["Air-dry clothes", 0]),
    activity("Oven", "(?:electric )?ovens?", "hour", 0.45, ["Use a smaller countertop oven", 0.25]),
    activity("Kettle", "(?:electric )?kettles?", "min", 0.012, ["Boil only the water you need", 0.007], 4),
    activity("Laptop / work from home", "laptops?|work(?:ed|ing)?[- ]from[- ]home|wfh", "hour", 0.015, ["Turn on laptop power saving", 0.01]),
    activity("Video call", "video[- ](?:calls?|meetings?|conferenc(?:es?|ing))|zoom(?: (?:calls?|meetings?))?|teams (?:calls?|meetings?)|google meet", "hour", 0.15, ["Switch to an audio call", 0.01]),
    activity("Microwave", "microwave(?: ovens?|s|d)?|microwaving", "min", 0.005, ["Reheat a smaller portion", 0.003], 5),

    activity("New T-shirt", "(?:new )?t[- ]?shirts?|(?:new )?tees?", "item", 5, ["Secondhand T-shirt", 0.5]),
    activity("Jeans", "jeans?|denim pants", "pair", 20, ["Secondhand jeans", 1]),
    activity("Phone charge", "phone charg(?:es?|ing)|charg(?:e|ed|ing) (?:my |a |the )?phone", "charge", 0.006, ["Use battery saver and charge less often", 0.001]),
    activity("Plastic bottle", "plastic (?:water )?bottles?|(?:bottled water|water bottles?)", "item", 0.08, ["Refill a reusable bottle", 0.005]),
    activity("Food delivery", "(?:food|meal|pizza|takeout) deliver(?:y|ies)|delivered (?:food|meals?|pizza)|uber eats|deliveroo|door[- ]?dash", "order", 0.72, ["Choose bicycle delivery", 0.06]),
    activity("Parcel delivery", "online (?:orders?|shopping)|parcels?|packages?|parcel deliver(?:y|ies)", "parcel", 0.87, ["Walk to a pickup point", 0.44])
  ];

  const examples = [
    "Beef burger, 12 km by car and 3 coffees",
    "30 min shower and 2 hours Netflix\n1 laundry load",
    "18 km electric car, vegan meal and oat latte",
    "650 km flight, 4 km bike and a new t-shirt",
    "2 plastic bottles, 1.5 hours gaming and a souvenir"
  ];

  // Match whole numeric tokens, with optional units before or after a keyword.
  const amountPattern = /(?<![\w.])(-?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*(km|kilomet(?:er|re)s?|mi|miles?|h|hrs?|hours?|m|min(?:s|utes?)?))?(?!\w|\.\d)/gi;
  const timeInHours = { min: 1 / 60, hour: 1 };

  function normalizeUnit(unit) {
    if (/^(km|kilomet)/i.test(unit)) return "km";
    if (/^mi(?:les?)?$/i.test(unit)) return "mile";
    return /^h/i.test(unit) ? "hour" : "min";
  }

  function findActivity(part) {
    let bestMatch = null;
    for (const entry of activities) {
      const match = entry.pattern.exec(part);
      if (match && (!bestMatch || match.index < bestMatch.index ||
          (match.index === bestMatch.index && match[0].length > bestMatch.length))) {
        bestMatch = { entry, index: match.index, length: match[0].length };
      }
    }
    return bestMatch?.entry ?? (/\b(?:driv(?:e|es|ing)|drove)\b/i.test(part) ? car : undefined);
  }

  function measure(part, entry) {
    const amounts = Array.from(part.matchAll(amountPattern), ([, value, unit]) => ({
      qty: Number(value),
      unit: unit ? normalizeUnit(unit) : null
    }));

    if (entry.unit === "km") {
      const distance = amounts.find(({ unit }) => unit === "km" || unit === "mile");
      if (distance) {
        const km = distance.unit === "mile" ? distance.qty * 1.609344 : distance.qty;
        return { qty: km, unit: "km", rateQty: km };
      }
    } else if (entry.unit in timeInHours) {
      const duration = amounts.find(({ unit }) => unit in timeInHours);
      if (duration) {
        const rateQty = duration.qty * (timeInHours[duration.unit] / timeInHours[entry.unit]);
        return { qty: duration.qty, unit: duration.unit, rateQty };
      }
    }

    const count = amounts.find(({ unit }) => unit === null)?.qty;
    const qty = entry.unit === "km" ? (count ?? entry.defaultQty) : (count ?? 1) * entry.defaultQty;
    return { qty, unit: entry.unit, rateQty: qty };
  }

  function round(value) {
    const scaled = value * 100;
    return Math.round(scaled + Number.EPSILON * Math.max(1, scaled)) / 100;
  }

  function analyze(input) {
    const items = [];
    const unknown = [];
    let total = 0;

    for (const rawPart of input.split(/,|\band\b|[\r\n]+/i)) {
      const original = rawPart.trim();
      if (!original) continue;

      const part = original.replace(/[‐‑–—]/g, "-").replace(/\s+/g, " ");
      const entry = findActivity(part);
      if (!entry) {
        unknown.push(original);
        continue;
      }

      const { qty, unit, rateQty } = measure(part, entry);
      const kg = rateQty * entry.rate;
      if (!Number.isFinite(kg) || !Number.isFinite(qty) || qty < 0) {
        unknown.push(original);
        continue;
      }

      const swap = entry.alternative && rateQty > 0
        ? { label: entry.alternative[0], savedKg: round(rateQty * (entry.rate - entry.alternative[1])) }
        : null;
      items.push({ label: entry.label, qty: round(qty), unit, kg: round(kg), swap });
      total += kg;
    }

    const totalKg = round(total);
    return {
      items,
      unknown,
      totalKg,
      comparison: { carKm: round(totalKg / 0.17), treeDays: round(totalKg / 0.06) }
    };
  }

  window.CarbonEngine = { analyze, examples, dailyBudgetKg };
}());
