# AquaControl Card

An animated aquarium card for Home Assistant, made for the **Link-Idea AquaController**.

Fish swim, plants sway, bubbles rise when the air pump runs, the filter flows, the heater glows,
the light follows the real brightness (moonlight at night), and food falls when you feed.
Live readings (water temperature, pH, TDS, room) and one-tap buttons for every output.
Dark and light themes, English and Arabic (right-to-left).

![Day](images/day.png) ![Night, Arabic](images/night-arabic.png)

## Install with HACS
1. HACS → ⋮ → **Custom repositories** → paste this repository's URL → type **Dashboard** → Add.
2. Search **AquaControl Card** → Download. HACS adds the dashboard resource by itself.
3. Reload the browser (Ctrl + F5).

## Manual install
Copy `aqua-card.js` to `/config/www/`, then Settings → Dashboards → ⋮ → Resources →
add `/local/aqua-card.js` as **JavaScript module**.

## Card configuration
```yaml
type: custom:aqua-card
prefix: aquarium_aqua1     # entity IDs of the controller start with this
title: Living room tank    # optional
fish: 5                    # 1-6
temp_low: 24               # colour limits (optional)
temp_high: 28
ph_low: 6.5
ph_high: 7.8
tds_high: 400
language: auto             # auto, en or ar
# entities:                # only if an entity ID is different
#   heater: switch.my_heater
```

Entity keys: `ph, tds, temp, roomT, roomH, lightLevel, alerts, alert, remDue, flow, light, filter,
heater, air, co2, vac, feedPause, leak, feedNow`.

The AquaController adds itself to Home Assistant through MQTT discovery (device "Aquarium aqua1").

Made by **Link-Idea**.
