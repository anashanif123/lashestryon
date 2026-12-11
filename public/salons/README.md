# Salon files

Each salon can have a file here, `<id>.json`, opened with a short link:

```
https://lashestryon.vercel.app/?s=<id>
```

The `id` is lowercase letters, numbers and dashes (e.g. `hi-lash`). Settings in the link
(`?s=hi-lash&embed=1`) still work and win over the file.

```json
{
  "salon": "Hi-Lash Lounge",
  "book": "https://the-salon-booking-page.example/book",
  "accent": "8c3b5e",
  "styles": ["natural", "cat-eye", "hybrid", "volume"],
  "style": "hybrid",
  "wa": "6421000000",
  "email": "bookings@salon.example",
  "gallery": [
    { "before": "salons/hi-lash/1-before.jpg", "after": "salons/hi-lash/1-after.jpg", "caption": "Hybrid, C curl, 9-12 mm" }
  ],
  "reviews": [
    { "name": "Client's first name", "text": "Her words, as she wrote them." }
  ]
}
```

| Field | What it does |
|---|---|
| `salon` | Name in the header, on saved images and in client requests |
| `book` | Booking link for "Book this look" |
| `accent` | Brand colour, 6-digit hex |
| `styles` / `style` | Styles offered, and the one shown first |
| `wa` | WhatsApp number with country code, digits only. Turns on "Send on WhatsApp" |
| `email` | Turns on "Send by email" |
| `gallery` | Before/after photos. Put the images in `public/salons/<id>/` (JPG, about 800 px wide). `before` is optional |
| `reviews` | Client reviews |

Only use real photos and real reviews, with the client's permission. `example.json` is a template
with placeholder images; open it with `?s=example`.
