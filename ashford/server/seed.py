"""The demo dealership's starting content. Every price, mileage and contact detail here is made up."""

TABS = ["Featured", "Supercars", "Grand Tourers", "Limousines", "SUVs"]


def car(car_id, make, model, year, price, miles, engine, power, gearbox, colour, tab, featured=False, text=""):
    return {
        "id": car_id,
        "make": make,
        "model": model,
        "year": year,
        "price": price,
        "miles": miles,
        "condition": "New" if miles < 100 else "Pre-owned",
        "engine": engine,
        "power": power,
        "gearbox": gearbox,
        "colour": colour,
        "tabs": (["Featured"] if featured else []) + [tab],
        "description": text or f"A {year} {make} {model} in {colour}, prepared by our workshop and ready to view.",
        "photos": [],
        "available": True,
    }


CARS = [
    car("ferrari-296", "Ferrari", "296 GTB", 2023, 254950, 3100, "3.0 V6 hybrid", "819 bhp", "8-speed automatic", "Rosso Corsa", "Supercars"),
    car("mclaren-750s", "McLaren", "750S", 2024, 279900, 900, "4.0 V8 twin-turbo", "740 bhp", "7-speed automatic", "Papaya", "Supercars"),
    car("lamborghini-huracan", "Lamborghini", "Huracán Performante", 2019, 219500, 6400, "5.2 V10", "631 bhp", "7-speed automatic", "Arancio Borealis", "Supercars"),
    car("bentley-gtc", "Bentley", "Continental GT", 2020, 134950, 12200, "4.0 V8", "542 bhp", "8-speed automatic", "Sequin Blue", "Grand Tourers", True),
    car("aston-db12-volante", "Aston Martin", "DB12", 2025, 199000, 15, "4.0 V8 twin-turbo", "671 bhp", "8-speed automatic", "Satin Magnetic Grey", "Grand Tourers"),
    car("porsche-911-cabriolet", "Porsche", "911 Carrera GTS Cabriolet", 2022, 129900, 8900, "3.0 flat-six twin-turbo", "473 bhp", "8-speed automatic", "Agate Grey", "Grand Tourers"),
    car("ferrari-roma-spider", "Ferrari", "Roma", 2023, 189500, 1800, "3.9 V8 twin-turbo", "612 bhp", "8-speed automatic", "Rosso Corsa", "Grand Tourers"),
    car("rolls-phantom", "Rolls-Royce", "Phantom", 2022, 389950, 7400, "6.75 V12", "563 bhp", "8-speed automatic", "Diamond Black", "Limousines", True),
    car("maybach-s680", "Mercedes-Maybach", "S 680", 2023, 199900, 5300, "6.0 V12", "603 bhp", "9-speed automatic", "Obsidian Black", "Limousines"),
    car("bentley-flying-spur", "Bentley", "Flying Spur", 2021, 149950, 11400, "6.0 W12", "626 bhp", "8-speed automatic", "British Racing Green", "Limousines"),
    car("rolls-cullinan", "Rolls-Royce", "Cullinan", 2023, 359000, 6100, "6.75 V12", "563 bhp", "8-speed automatic", "Black", "SUVs", True),
    car("mercedes-g63", "Mercedes-AMG", "G 63", 2023, 164950, 2500, "4.0 V8 twin-turbo", "577 bhp", "9-speed automatic", "Obsidian Black", "SUVs"),
    car("lamborghini-urus", "Lamborghini", "Urus", 2021, 189900, 9800, "4.0 V8 twin-turbo", "641 bhp", "8-speed automatic", "Blu Eleos", "SUVs"),
    car("aston-dbx707", "Aston Martin", "DBX707", 2024, 169500, 3700, "4.0 V8 twin-turbo", "697 bhp", "9-speed automatic", "Magnetic Silver", "SUVs"),
]

# The cut-out from the 3D model's preview picture, then the free-licence photos (credited on /cars/credits).
PHOTOS = {  # every photo is a scene: /cars/cars/NAME.jpg (outdoors) + NAME.webp (the car cut out of it)
    "aston-db12-volante": 1,
    "aston-dbx707": 1,
    "bentley-flying-spur": 2,
    "bentley-gtc": 1,
    "ferrari-296": 1,
    "ferrari-roma-spider": 1,
    "lamborghini-huracan": 1,
    "lamborghini-urus": 1,
    "maybach-s680": 1,
    "mclaren-750s": 1,
    "mercedes-g63": 1,
    "porsche-911-cabriolet": 1,
    "rolls-cullinan": 1,
    "rolls-phantom": 1,
}
for item in CARS:
    item["photos"] = [f"/cars/cars/{item['id']}-v4-{n}.webp" for n in range(PHOTOS.get(item["id"], 0))]

def section(section_id, kind, **data):
    return {"id": section_id, "type": kind, "hidden": False, "data": data}


PAGES = {
    "home": [
        section("home-arrivals", "arrivals", title="Newly arrived", count=3),
        section("home-offer", "offer", title="Part exchange", text="Bring your current car. We value it while you view.", button="Book a valuation"),
        section("home-reviews", "reviews", title="What owners say", items=[
            {"name": "Demo customer, Surrey", "text": "Unhurried, honest and immaculately presented."},
            {"name": "Demo customer, Leeds", "text": "The car was exactly as described. Collection took twenty minutes."},
        ]),
    ],
    "about": [
        section("about-story", "text", title="About Ashford & Vale",
                text="A made-up British dealer of new and pre-owned luxury cars, created to show what a showroom online can feel like."),
        section("about-banner", "banner", title="Viewings by appointment", text="One customer, one car, the whole room.", image=""),
    ],
    "contact": [
        section("contact-text", "text", title="Visit or write",
                text="Ashford & Vale is a demonstration. The address, number and opening hours are invented.\n\nMonday to Saturday, 9am to 6pm."),
    ],
}

CONTENT = {
    "business": {
        "name": "Ashford & Vale",
        "tagline": "Luxury motor cars, new and pre-owned",
        "phone": "07700 900417",
        "email": "hello@ashfordvale.example",
        "address": "1 Demo Lane, London",
        "hours": "Monday to Saturday, 9am to 6pm",
        # The car in the 3D hero: the dealer's own made-up coachbuilt car, not one for sale off the shelf.
        "commission": ("The Commission is Ashford & Vale's own coachbuilt grand tourer, built one at a time to order. "
                       "Three paint finishes: Carmine Candy, Pearly Swirly and Torched Graphite. From £485,000, about nine "
                       "months to build, discussed in person by appointment."),
    },
    "tabs": TABS,
    "cars": CARS,
    "pages": PAGES,
}
