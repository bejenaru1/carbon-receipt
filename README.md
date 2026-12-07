# Carbon Receipt

![Carbon Receipt: type your day, get the bill for the planet](media/cover.png)

Type what you did today and get a thermal-paper receipt for its estimated carbon footprint.

**Try it live:** https://bejenaru1.github.io/carbon-receipt/

**Example receipt:** [beef burger, car and coffees](https://bejenaru1.github.io/carbon-receipt/#day=Beef%20burger%2C%2012%20km%20by%20car%20and%203%20coffees)

## Inspiration

A shop receipt makes it easy to see what added up. We wanted that same feeling for an ordinary day. A train ride, lunch, and a load of laundry fit on one slip, with a total at the bottom and a few practical swaps right where they matter.

## What it does

Enter a day in plain words, such as `8 km on an e-bike, a slice of pizza, 30 min video call`. Carbon Receipt itemizes the estimated kilograms of CO₂e and shows where a lower-carbon swap could save some. It compares the total with a daily benchmark of 6.3 kg and gives rough equivalents in car kilometres and days of CO₂ uptake by one tree. Unrecognized phrases stay visible so you can reword them.

The receipt behaves like a real till receipt:

- **It prints.** A thermal printer feeds the paper out line by line, with a printer buzz made live with the Web Audio API (no audio files). A mute button on the printer remembers your choice.
- **It settles the bill.** Under TOTAL, the receipt charges your day against a daily 1.5°C budget of 6.3 kg. Stay under and you get "CHANGE DUE" and a green WITHIN BUDGET stamp. Go over and you get "OVER BUDGET", how many times a fair share you used, and a red stamp.
- **It suggests swaps.** Each item with a lower-carbon alternative lists the saving, and the receipt totals what you could save.
- **You can keep it or share it.** Download the receipt as a PNG, or copy a share link that reprints the exact same receipt when someone opens it. The day's text travels in the link's `#` fragment, which browsers never send to a server.

## How we built it

We used vanilla HTML, CSS, and JavaScript. A keyword engine reads aliases, counts, distances, and durations, then applies a small table of emissions factors. CSS gives the result its thermal-paper look, and html2canvas turns the receipt into a downloadable image in the browser. The app has no backend. Your activity text and receipt stay in the browser. The page loads fonts and html2canvas from public CDNs.

## Challenges

Ordinary phrases can point to more than one activity. `Uber Eats` is a delivery, `Uber` is a ride, and `electric bike` needs a different factor from `bike`. We also had to pick useful defaults for entries like `shower` and keep units consistent when someone writes `30 min` for a factor expressed per hour.

## Accomplishments

The engine now recognizes 55 activities and gives itemized estimates and swap savings from a single text box. The browser test page covers the original examples, the added activities, and phrases such as `pizza delivery`, which matches the delivery trip.

## What we learned

The assumptions matter as much as the arithmetic. One line on the receipt might mean a slice, a whole appliance cycle, or a kilometre of travel. Writing down those units also made it easier to explain what the receipt can estimate and to suggest a swap on the same basis.

## What's next

Let users adjust assumed portions and distances on the receipt, then add regional electricity and travel factors so the same activity can reflect where it happened.

## Data sources

The factors are illustrative. Mixed foods assume typical portions, and appliance estimates vary by equipment and electricity mix. The daily benchmark uses the scale of SEI's 2030 reference of 2.3 tonnes of CO₂ per person per year, rounded to 6.3 kg per day for comparison with the app's CO₂e estimates.

- Food ingredients and representative portions. [Poore & Nemecek, 2018](https://doi.org/10.1126/science.aaq0216)
- Beer production and packaging. [Amienyo & Azapagic, 2016](https://doi.org/10.1007/s11367-016-1028-6)
- Boxed wine and other wine packaging. [Ferrara & De Feo, 2020](https://doi.org/10.1016/j.jclepro.2020.120888)
- Travel and electricity. [UK DESNZ greenhouse gas conversion factors](https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting)
- E-bikes, e-scooters, and pedal-bike lifecycle estimates. [International Transport Forum, Greener Micromobility](https://www.itf-oecd.org/greener-micromobility)
- Appliance power and dryer cycles. [US Department of Energy appliance examples](https://www1.eere.energy.gov/education/pdfs/efficiency_energyinhome.pdf), [ENERGY STAR residential dryer scoping report](https://www.energystar.gov/sites/default/files/asset/document/ENERGY_STAR_Scoping_Report_Residential_Clothes_Dryers.pdf)
- Video and audio call estimates. [Obringer et al., 2021](https://doi.org/10.1016/j.resconrec.2020.105389)
- On-demand meal delivery trips by car and bicycle. [London meal-delivery case study](https://eprints.lancs.ac.uk/148600/1/Cities_paper_Meal_deliveries_FINAL_EDITED_full_paper.pdf)
- Parcel delivery to the door or a pickup point. [Fraunhofer ISI OENO study](https://bevh.org/en/daten-studien/oeno-untersuchungen-zur-oekologischen-nachhaltigkeit-des-onlinehandels-in-deutschland/executive-summary-and-political-recommendations-english)
- Clothing and PET packaging. [European Environment Agency textiles analysis](https://www.eea.europa.eu/en/topics/in-depth/textiles), [Levi Strauss 501 jeans lifecycle assessment](https://www.levistrauss.com/wp-content/uploads/2015/03/Full-LCA-Results-Deck-FINAL.pdf), [US EPA WARM packaging factors](https://www.epa.gov/system/files/documents/2023-12/warm_containers_packaging_and_non-durable_goods_materials_v16_dec.pdf)
- 2030 global per-person benchmark for a 1.5°C pathway. [Stockholm Environment Institute, The inequality-emissions link](https://www.sei.org/wp-content/uploads/2022/01/emissions-inequality-2030.pdf#page=5)

## How to run

Open [index.html](index.html) in a browser. To serve it locally, run this from the project folder and visit [localhost:8000](http://localhost:8000).

```sh
python -m http.server
```

Open [test.html](test.html) to see the examples and assertion results.

## Credits

Built with Claude Code and Codex for the Dev Winter of Creativity hackathon.
