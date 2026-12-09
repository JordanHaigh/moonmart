using System;
using System.Collections.Generic;
using System.Linq;

namespace Moonmart
{
    [Serializable]
    public sealed class ShiftSave
    {
        public int version = 1, night = 1, coins = 24, tokens, spending;
        public string phase = "prep";
        public bool clean, enteredShop;
        public float minutes;
        public List<Stock> stock = new List<Stock>();
        public List<Visit> roster = new List<Visit>();
        public List<Sale> transactions = new List<Sale>();
        public List<string> clues = new List<string>();
        public List<string> shoreLanterns = new List<string>();
        public List<Bond> bonds = new List<Bond>();
    }

    [Serializable]
    public sealed class Stock
    {
        public string id;
        public int reserve, display;
    }

    [Serializable]
    public sealed class Visit
    {
        public string id;
        public float at;
    }

    [Serializable]
    public sealed class Sale
    {
        public string visitor, tender, packing;
        public int total;
        public bool preferred;
    }

    [Serializable]
    public sealed class Bond
    {
        public string id;
        public int value;
    }

    public sealed class Shop
    {
        private const float ClosingTime = 330;
        private static readonly string[] Days = { "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday" };
        private readonly Action<ShiftSave> save;
        public ShiftSave State { get; }
        public string Day => Days[(State.night - 1) % Days.Length];
        public bool Rainy => State.night % 3 != 2;
        public bool Closed => State.phase == "closed";
        public bool Open => State.phase == "open";
        public bool CanClose => Open && (State.transactions.Count > 0 || State.minutes >= ClosingTime);
        public bool ReceiptReady => State.night >= 3 && Has("pip") && !Has("receipt");
        public IReadOnlyDictionary<string, Product> Products { get; }
        public IReadOnlyDictionary<string, Visitor> Visitors { get; }
        private readonly Dictionary<string, Stock> stock;

        public Shop(WorldData data, ShiftSave prior, Action<ShiftSave> save)
        {
            Products = data.products.ToDictionary(p => p.id);
            Visitors = data.visitors.ToDictionary(v => v.id);
            this.save = save;
            State = prior?.version == 1 ? prior : new ShiftSave();
            State.night = Math.Max(1, State.night);
            State.minutes = Math.Max(0, Math.Min(ClosingTime, State.minutes));
            State.stock ??= new List<Stock>();
            State.roster ??= new List<Visit>();
            State.transactions ??= new List<Sale>();
            State.clues ??= new List<string>();
            State.bonds ??= new List<Bond>();
            State.shoreLanterns ??= new List<string>();
            stock = new Dictionary<string, Stock>();
            foreach (var product in data.products)
            {
                var row = State.stock.Find(item => item != null && item.id == product.id);
                stock.Add(product.id, row ?? new Stock { id = product.id, reserve = product.initial });
            }
            State.stock = stock.Values.ToList();
        }

        public Stock Quantity(string id) => stock[id];
        public bool Has(string clue) => State.clues.Contains(clue);
        public bool Served(string visitor) => State.transactions.Exists(sale => sale.visitor == visitor);
        public void Persist() => save(State);

        public void Discover(string clue)
        {
            if (Has(clue)) return;
            State.clues.Add(clue);
            RevealDoor();
            Persist();
        }

        private void RevealDoor()
        {
            if (Closed && State.night >= 5 && Has("receipt") && !Has("threshold"))
                State.clues.Add("threshold");
        }

        public void Enter()
        {
            if (State.enteredShop) return;
            State.enteredShop = true;
            Persist();
        }

        public void Light(string lantern)
        {
            if (State.shoreLanterns.Contains(lantern)) return;
            State.shoreLanterns.Add(lantern);
            Persist();
        }

        public string Restock(Product product)
        {
            if (Closed) return "The stockroom is closed for the night.";
            var row = Quantity(product.id);
            int count = Math.Min(3, Math.Min(row.reserve, product.capacity - row.display));
            if (count <= 0) return row.reserve > 0 ? "That display is full." : "Order more from the supplier.";
            row.reserve -= count;
            row.display += count;
            Persist();
            return $"{count} × {product.name} moved to display.";
        }

        public string Order(Product product)
        {
            if (Closed) return "The supplier is closed for the night.";
            if (State.coins < product.cost) return "There aren’t enough coins for that delivery.";
            var row = Quantity(product.id);
            if (row.reserve >= product.capacity * 2) return "There’s no more room in storage.";
            State.coins -= product.cost;
            State.spending += product.cost;
            row.reserve++;
            Persist();
            return $"{product.name} delivered to storage.";
        }

        public string BrewIssue(Product recipe)
        {
            if (Closed) return "The kettle is closed for the night.";
            var leaves = Quantity(recipe.ingredient);
            if (leaves.reserve == 0 && leaves.display == 0) return "You’re out of these leaves.";
            return Quantity(recipe.id).display >= recipe.capacity ? "All the cups are already filled." : null;
        }

        public string Brew(Product recipe)
        {
            string issue = BrewIssue(recipe);
            if (issue != null) return issue;
            var leaves = Quantity(recipe.ingredient);
            if (leaves.reserve > 0) leaves.reserve--;
            else leaves.display--;
            Quantity(recipe.id).display++;
            Persist();
            return $"{recipe.name} is ready.";
        }

        public void StartShift()
        {
            if (State.phase != "prep") return;
            State.phase = "open";
            State.minutes = 0;
            bool first = State.night == 1;
            string usual = first ? "miriam_underwood" :
                new[] { "miriam_underwood", "sabine_kersey", "mara" }[State.night % 3];
            string later = State.night < 4 ? "sabine_kersey" : Rainy ? "lucien" :
                Quantity("moonflower_tea").display > 0 ? "fern" : "wren";
            var visits = new List<Visit>
            {
                new Visit { id = first ? "agnes" : usual, at = 2 },
                new Visit { id = first ? usual : "agnes", at = 21 },
                new Visit { id = later, at = Rainy ? 57 : 79 },
                new Visit { id = "mara", at = 117 },
                new Visit { id = "ordinary", at = 148 }
            };
            if (State.night >= 2 && (!Has("pip") || Day == "Tuesday" || Quantity("strawberry_milk").display > 0))
                visits.Insert(2, new Visit { id = "pip", at = Has("pip") ? 52 : 32 });
            State.roster = visits.GroupBy(visit => visit.id).Select(group => group.First()).ToList();
            Persist();
        }

        public void Clean()
        {
            if (Closed || State.clean) return;
            State.clean = true;
            Persist();
        }

        public string Sell(Visitor visitor, IReadOnlyList<string> scanned, string packing, string tender)
        {
            if (!Open || Served(visitor.id)) return "This order is no longer at the counter.";
            var required = visitor.items.ToLookup(id => id);
            if (scanned.Count != visitor.items.Length ||
                required.Any(group => scanned.Count(id => id == group.Key) != group.Count()))
                return "Scan the full order first.";
            foreach (var group in required)
                if (Quantity(group.Key).display < group.Count()) return $"You still need {Products[group.Key].name}.";
            if (packing != "paper" && packing != "careful" && packing != "reusable")
                return "Choose a bag first.";
            if (visitor.supernatural ? tender != "moon" : tender != "cash" && tender != "card")
                return "Choose a payment type.";

            int price = visitor.items.Sum(id => Products[id].price);
            int total = tender == "moon" ? Math.Max(1, (price + 3) / 4) : price;
            foreach (var group in required) Quantity(group.Key).display -= group.Count();
            if (tender == "moon") State.tokens += total;
            else State.coins += total;
            bool preferred = packing == visitor.packing;
            var bond = State.bonds.Find(row => row.id == visitor.id);
            if (bond == null)
            {
                bond = new Bond { id = visitor.id };
                State.bonds.Add(bond);
            }
            bond.value += preferred ? 2 : 1;
            State.transactions.Add(new Sale { visitor = visitor.id, tender = tender, total = total, packing = packing, preferred = preferred });
            if (visitor.id == "pip" && !Has("pip")) Discover("pip");
            else Persist();
            return null;
        }

        public void Close()
        {
            if (!CanClose) return;
            State.phase = "closed";
            RevealDoor();
            Persist();
        }

        public void NextNight()
        {
            if (!Closed) return;
            State.night++;
            State.phase = "prep";
            State.minutes = 0;
            State.roster.Clear();
            State.transactions.Clear();
            State.spending = 0;
            State.clean = false;
            foreach (var item in Products.Values.Where(product => product.cost == 0))
                Quantity(item.id).display = 0;
            Quantity("bread").reserve = Math.Max(2, Quantity("bread").reserve);
            Quantity("biscuits").reserve = Math.Max(1, Quantity("biscuits").reserve);
            var milk = Quantity("strawberry_milk");
            if (!Has("pip") && milk.reserve == 0 && milk.display == 0) milk.reserve = 1;
            Persist();
        }

        public void Tick(float delta)
        {
            if (!Open) return;
            int before = (int)(State.minutes / 10);
            State.minutes = Math.Min(ClosingTime, State.minutes + delta * 1.25f);
            if (before != (int)(State.minutes / 10)) Persist();
        }
    }
}

