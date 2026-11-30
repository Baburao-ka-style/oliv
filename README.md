# Oliv, Taste the Calm

A concept website for **Oliv**, a pure-veg café in Nashik with a private mini theatre and two celebration halls.

**The idea:** every room at Oliv has its own light, and each light has its own shape: a round pod, a glowing arch, a tall chandelier. The site is a walk through those lights.

## What's on the page

| Section | What happens |
| --- | --- |
| Hero | Oliv's wooden seating pod, modelled in real-time 3D. Drag to spin the cup. Scroll to fly inside. |
| Rooms | One ring of light changes shape and colour to match each room's real fixture. |
| Food | Photos of Oliv's plates, cut out and given 3D relief with depth maps and a moving light. |
| Mocktails | Choose one of nine drinks. The glass drains and refills, and you can stir it. |
| Menu | All 147 items in the style of Oliv's ring-bound menu, with search and a budget slider. |
| Theatre | A neon "Oliv" sign draws itself, and a switch dims the lights. |
| Celebrate | The two halls, with 3D balloons you can pop. |
| Reserve | Fill in a sentence and it becomes a ready-to-send WhatsApp message to Oliv. |

It also shows live open or closed status in Nashik time, supports reduced motion and keyboard use, and lowers 3D quality automatically on slower devices.

## Run it

Needs Node.js 20.19 or newer (or 22.12 or newer).

```bash
npm install
npm run dev
```

Then open http://localhost:5199. `npm run build` creates the production site in `dist/`.

## Deploy on Vercel

Import the GitHub repository in Vercel and press **Deploy**. It detects Vite automatically, so there are no settings or environment variables to add.

## Edit the content

- **Menu and prices:** `src/data/menu.js`
- **Opening hours, WhatsApp number, room text and featured dishes:** `src/data/site.js`
- **Address, phone links, rating and other text:** `index.html`
- **Colours and fonts:** top of `src/styles/main.css`

## Where the information came from (November 2026)

- **Menu and prices:** Oliv's printed menu, which is the same on Zomato and Google.
- **Hours, phone and rating:** Google (4.9 from 1,061 reviews).
- **Address:** Zomato and Google.
- **Pure veg:** EazyDiner. **Jain options:** a local food page's post found through Google.
- **Photos:** Oliv's Zomato gallery, plus photos Oliv posted on its Google profile. Colours were adjusted, and the plates were cut out. A thin cropped edge of the Triple Schezwan plate was rebuilt.

## Before this becomes the official site

1. Get Oliv's permission to use its name, logo and photos. Ask for the original photo files too.
2. Ask Oliv to confirm:
   - the prices, opening hours and Jain options
   - the names of the three featured dishes, which were matched to the photos by eye
   - the room names: The Pod, The Arch, The Pampas Room, The Leaf Wall and The Chandelier were made up for this site
   - the room, theatre and hall descriptions
3. In `index.html`, remove the `noindex` line so Google can list the site. Remove the concept note in the footer.
4. In `index.html`, change `og:image` to a full URL, such as `https://your-domain/img/lounge.webp`, so link previews show a photo.

The reservation form sends to Oliv's **real** WhatsApp number. Be careful not to press send there during a demo.

## Built with

Vite, Three.js, GSAP ScrollTrigger and Lenis. Fonts are Young Serif, Figtree, Niconne and Sacramento, all included in the build.
