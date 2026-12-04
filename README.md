# CASSIOPIA-
# 🌸 Bloom

**Safe, silent, and hers.**

> On the outside, Bloom is a period tracker. When she is ready, it blooms into a protected space to report violence, keep evidence safe, and reach help, without anyone around her noticing.

**Hackathon Track:** Track 1: Reporting GBV & Accessing Support
**Status:** Hackathon prototype 🚧

---

## 📌 Table of Contents
1. [The Problem](#-the-problem)
2. [Why We Chose This Track](#-why-we-chose-this-track)
3. [Our Solution](#-our-solution)
4. [Key Features](#-key-features)
5. [Safety, Privacy & Do No Harm](#-safety-privacy--do-no-harm)
6. [Tech Stack](#-tech-stack)
7. [Project Structure](#-project-structure)
8. [Getting Started](#-getting-started)
9. [Team](#-team)
10. [Limitations (Honest Notes)](#-limitations-honest-notes)
11. [Roadmap](#-roadmap)

---

## 🔴 The Problem

Women who experience violence often cannot get help because of:
- Fear of the abuser, who is often someone they know
- Fear of blame, stigma, or losing their home or children
- Services that are scattered, so she must retell her story again and again
- Reports that disappear with no response
- Evidence she is afraid to keep, because her phone may be checked
- Money: no income and nowhere to go

## 🎯 Why We Chose This Track

58%  Suffered in Silence  : 58 % Of women who experienced physical or sexual violence neither sought help nor disclosed their experiences to anyone.
and this system plan on changing that by working the reason they dont talk about or seek help .

## 💡 Our Solution

Bloom works in four steps:

1. **Hide.** It is a working period tracker, so it raises no suspicion.
2. **Bloom.** A secret tap plus her passcode opens the protected space.
3. **Tell once.** She files one report and gets one case ID. Legal, medical, and support teams continue from it with her consent.
4. **Follow through.** She can see the status of her case, so reports never disappear.

## ✨ Key Features

| Area | Feature | Prototype Status |
|---|---|---|
| **Safety** | Disguised period tracker | **[TO UPDATE]** |
| | Hidden tap + passcode ("bloom") | |
| | Duress passcode (opens a harmless fake view) | |
| | One-tap quick exit | |
| | Zero-trace design and end-to-end encryption | |
| | Safe contact settings (she chooses how and when advisers reach her) | |
| **Evidence** | Hidden evidence vault | |
| | Timestamps and SHA-256 fingerprints | |
| | Encrypted cloud backup | |
| | Pre-clinic evidence preservation guide | |
| **Guidance** | AI guide in her language | |
| | Rights and legal information | |
| **Coordination** | Tell it once, one case ID | |
| | Consent screen (she decides who sees what) | |
| | Service finder map with live availability | |
| | Case tracking and follow-up | |
| | One-Stop Center fast-track token | |
| | 72-hour / 120-hour medical countdown | |
| **Support** | Donor-funded costs (admin side) | |
| | Link to partner employers | |
| **Emergency** | One-button alert with live location | |
| | Loud alarm and accidental-trigger prevention | |
| **Access** | Amharic, Afaan Oromoo, Tigrinya | |
| | SMS / USSD access | |
| | Low-bandwidth and offline mode | |

**Status key:** ✅ Working in prototype · 🎭 Simulated for demo · 🗺️ Roadmap


## 🧰 Tech Stack

- **Frontend:** React (PWA)
- **Backend:** Python, FastAPI
- **Database:** Supabase
- **AI:** Gemini API
- **Encryption:** Web Crypto API
- **Maps:** Leaflet + OpenStreetMap
- **Design:** Figma



## 📁 Project Structure

```
bloom/
├── frontend/     # Survivor app and staff dashboard (React)
├── backend/      # API, database logic, AI endpoint (FastAPI)
├── docs/         # SRS, designs, pitch material
├── data/         # Fake sample data only
└── README.md
```



## 👥 Team

| Name | Role | Area |
|---|---|---|
| betelhem solomon | Frontend lead | Survivor app |
| betelhem sefiw | Backend lead | API and database |
| bontu bekele | Security | Vault and encryption |
| betelhem nurlachew and bethelhem hailu | AI and content | AI guide, translations |

## ⚠️ Limitations (Honest Notes)

- Bloom is a **hackathon prototype**, not a finished product. It uses **fake data only**.
- A web app cannot fully control a phone's browser history or all traces.
- Alerts to police or responders need **real partnerships**, which are simulated in this demo.
- Medical, legal, and service information must be **verified by professionals** before real use.
- Translations need review by native speakers.
- Parts of the code were written with AI assistance and reviewed by the team. **[Keep or remove, as the team decides.]**
- Bloom does not replace emergency services. In immediate danger, contact local emergency services.

## 🗺️ Roadmap

- Real partnerships with hospitals, legal aid, shelters, and police
- Full Tigrinya support and voice-first mode
- Real USSD integration
- Security review by experts
- Pilot with a women's support organization

---

*Built for the Women's Tech Innovation Hackathon 2026 ·*
