---
id: ccna-notitie-ai-machinelearning
title: AI en Machine Learning in netwerken
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Overzicht van AI, machine learning, de soorten ML, predictive en generative AI en de toepassingen ervan in netwerken en Cisco Catalyst Center.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: beginner
tech: [AI, Machine Learning, Predictive AI, Generative AI, Catalyst Center]
tags: [ccna, cursusnotities, ai, machine-learning, deep-learning, predictive-ai, generative-ai, catalyst-center, kunstmatige intelligentie]
wp: [B1-K2-W2]
related: [ccna-notitie-introduction-to-network-automation, ccna-notitie-software-defined-networking, ccna-notitie-terraform]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Dit artikel legt uit wat kunstmatige intelligentie (AI) en machine learning (ML) zijn, welke soorten ML er bestaan, wat het verschil is tussen predictive en generative AI, en hoe AI in netwerken wordt ingezet, onder andere in Cisco Catalyst Center.

## Wat is AI?

**Artificial Intelligence (AI)** gebruikt computers om intelligentie te simuleren, zodat ze gedrag vertonen dat meestal met mensen wordt geassocieerd: patronen herkennen, leren, beslissingen nemen en problemen oplossen.

Hoewel ChatGPT nu in ieders gedachten is, is het AI-vakgebied veel breder. Voorbeelden:

- **Virtuele assistenten**: Siri, Alexa, Google Assistant
- **Aanbevelingssystemen**: aanbevelingen van Netflix, YouTube en Amazon
- **Zelfrijdende auto's en robotica**: Tesla FSD, Waymo
- **Chatbots**: ChatGPT, virtuele conciërges
- **Spelen en spelanalyse**: Stockfish (schaken), AlphaGo (Go)
- ... en nog veel meer

AI wordt steeds belangrijker door meer rekenkracht, de beschikbaarheid van big data en doorbraken in AI-onderzoek (de AI-boom sinds de release van ChatGPT).

## Wat is ML?

**Machine learning (ML)** is een deelgebied van AI dat computers laat leren van data en beter laat worden zonder expliciete programmering.

- In plaats van vastgelegde instructies (door een mens geprogrammeerd) herkennen ML-algoritmen patronen in data en doen ze voorspellingen of nemen ze beslissingen op basis van die patronen.

De verhouding is een geneste structuur:

```text
AI
 └── Machine Learning (ML)
      └── Deep Learning
```

## Soorten ML

| Soort | Kern |
|---|---|
| **Supervised learning** | Het model wordt getraind op gelabelde data, waarbij de juiste antwoorden worden meegegeven, om voorspellingen of classificaties op nieuwe data te doen. |
| **Unsupervised learning** | Het model krijgt ongelabelde data en zoekt zelf patronen, verbanden of groepen. |
| **Reinforcement learning** | Het model leert door te interacteren met een omgeving en beloningen of straffen te krijgen voor zijn acties, om zijn prestaties op termijn te maximaliseren. |
| **Deep learning** | Een gespecialiseerd deelgebied van ML dat neurale netwerken met meerdere lagen gebruikt voor grote datasets en complexe taken zoals beeldherkenning en natuurlijke taalverwerking. |

## Supervised learning

Supervised learning traint het model op een **gelabelde dataset**. Bij elke invoer voor de training hoort een label. Door deze gelabelde voorbeelden te bestuderen leert het model de relatie tussen de data en het gegeven label. Daardoor kan het nieuwe, onbekende data met hoge nauwkeurigheid classificeren.

**Voordelen**

- Zeer nauwkeurig als gelabelde data beschikbaar is.
- Eenvoudig te begrijpen en te implementeren.

**Nadelen**

- Vereist grote gelabelde datasets, die duur en tijdrovend zijn om te maken.
- De uitvoer is beperkt tot de labels in de trainingsdata.

## Unsupervised learning

Unsupervised learning traint het model op een **ongelabelde dataset**.

- Er worden geen vooraf gedefinieerde labels gegeven.
- Het model kan zonder menselijk toezicht patronen, structuren of verbanden in de data ontdekken.
- Het groepeert (clustert) vergelijkbare datapunten op basis van gedeelde kenmerken.

**Voordelen**

- Geen gelabelde data nodig.
- Onthult verborgen patronen.

**Nadelen**

- De resultaten moeten worden geïnterpreteerd en gelabeld.
- Minder nauwkeurig.

## Reinforcement learning

Reinforcement learning traint een model door acties in een omgeving te belonen of te straffen om de prestaties op termijn te maximaliseren. Het model leert acties te kiezen die de hoogste beloning of het beste resultaat opleveren.

**Hoe het werkt**

- Het model (een **agent** genoemd) interacteert met een omgeving.
- Het voert een actie uit en krijgt feedback (beloning of straf).
- Na verloop van tijd leert het welke acties tot de beste resultaten leiden.

```text
Agent --actie--> Omgeving
Agent <--beloning of straf + nieuwe toestand-- Omgeving
```

**Toepassingen**

- **Zelfrijdende auto's**: veilig leren navigeren door vallen en opstaan.
- **Game AI**: strategieën beheersen in schaken, Go of videogames.
- **Robotica**: robots leren lopen, voorwerpen oppakken of taken uitvoeren.

**Voordelen**

- Kan complexe gedragingen leren.
- Past zich aan dynamische omgevingen aan.

**Nadelen**

- Kost veel resources.
- Risico op suboptimaal leren als het beloningssysteem niet goed is ontworpen.

## Deep learning

Deep learning gebruikt **artificiële neurale netwerken** om grote en complexe datasets te verwerken en ervan te leren.

- Een artificieel neuraal netwerk is een rekenmodel dat is geïnspireerd door hoe biologische neurale netwerken, zoals het menselijk brein, informatie verwerken.
- Data gaat door meerdere lagen van nodes (neuronen), waarbij elke laag steeds abstractere kenmerken haalt.
- Het neurale netwerk kan worden getraind met supervised, unsupervised en/of reinforcement-methoden.

```text
Invoerlaag --> Verborgen lagen (kenmerken) --> Uitvoerlaag
```

**Voordelen**

- Sterk in grote, ongestructureerde datasets zoals afbeeldingen, audio en tekst.
- Behaalt topprestaties bij beeldherkenning, natuurlijke taalverwerking (NLP) en autonoom rijden.

**Nadelen**

- Kost veel resources.
- Het model kan een "black box" zijn, waardoor het moeilijk is te begrijpen hoe het tot zijn beslissingen komt.

## Predictive en generative AI

| Type | Wat het doet | Voorbeelden |
|---|---|---|
| **Predictive AI** | Gebruikt ML om historische data te analyseren en toekomstige uitkomsten of trends te voorspellen. | Anomaliedetectie in beveiliging, weersvoorspelling |
| **Generative AI** | Gebruikt ML om patronen uit bestaande data te leren en nieuwe content te maken, zoals tekst, afbeeldingen of audio. | ChatGPT, Gemini, Midjourney, DALL-E |

## Predictive AI

Predictive AI analyseert historische data om toekomstige uitkomsten, trends of gebeurtenissen te voorspellen.

- Het model herkent patronen en correlaties in data uit het verleden.
- De geleerde patronen worden toegepast om voorspellingen te doen.

**Toepassingen**

- **Gezondheidszorg**: patiëntuitkomsten of ziekteverloop voorspellen.
- **Netwerkbeveiliging**: anomalieën detecteren die op een mogelijke dreiging of storing wijzen.
- **Verkeersmanagement**: congestie voorspellen op basis van historische en realtime verkeersdata.
- **Bedrijfsprognoses**: verkooptrends of klantgedrag voorspellen.
- **Weersvoorspelling**: meteorologische data analyseren om weersomstandigheden te voorspellen.

**Voordelen**

- Verbetert besluitvorming door bruikbare inzichten te leveren.
- Detecteert mogelijke problemen voordat ze optreden (bijvoorbeeld netwerkproblemen of zwaar weer).

**Nadelen**

- Vereist hoogwaardige, relevante historische data.
- De nauwkeurigheid hangt af van hoe goed de patronen uit het verleden generaliseren naar nieuwe scenario's.

## Generative AI

Generative AI leert patronen uit bestaande data en maakt nieuwe content, zoals tekst, afbeeldingen en audio. Het richt zich op uitvoer die lijkt op de data waarop het is getraind.

**Toepassingen**

- **Tekstgeneratie**: ChatGPT, Gemini, Copilot (LLM's)
- **Beeldgeneratie**: Midjourney, DALL-E
- **Videogeneratie**: Sora (OpenAI), Veo 2 (Google)

**Voordelen**

- Geschikt voor creatieve taken waarbij menselijke inbreng beperkt of tijdrovend is.
- Maakt automatisering van contentcreatie in veel vakgebieden mogelijk.

**Nadelen**

- Risico op misbruik (bijvoorbeeld deepfakes, plagiaat).
- Gegenereerde content is maar zo goed als de kwaliteit van het trainingsmateriaal.
- Hallucinaties (het model verzint onjuiste informatie).

## Predictive en generative AI in netwerken

**Predictive AI**

- **Traffic forecasting**: netwerkverkeerspatronen voorspellen om bandbreedte te optimaliseren en congestie te voorkomen.
- **Detectie van beveiligingsdreigingen**: anomalieën of verdachte patronen in realtime herkennen om mogelijke dreigingen te beperken.
- **Predictive maintenance**: hardwarestoringen voorspellen door historische en actuele prestatiedata te analyseren, zodat downtime afneemt.

**Generative AI**

- **Netwerkdocumentatie**: documentatie over netwerkconfiguraties, beleid enzovoort genereren.
- **Configuratiegeneratie**: automatisch configuraties voor netwerkapparaten genereren op basis van gewenst beleid en eisen.
- **Netwerkontwerp**: geoptimaliseerde netwerkindelingen of aanpassingen voorstellen, afgestemd op specifieke bedrijfsbehoeften en workloads.
- **Troubleshooting**: oplossingen of diagnoses maken op basis van logbestanden of foutmeldingen.
- **Scriptgeneratie**: automatisch scripts voor netwerkautomatisering maken (bijvoorbeeld Python-scripts om netwerkapparaten te configureren).

## AI in Cisco Catalyst Center

> [!INFO] Dit onderdeel staat niet in de CCNA 1.1-leerdoelen en is aanvullende kennis. Cisco heeft hierover een video (jitl.jp/cat-ai) met meer detail.

Cisco Catalyst Center (voorheen DNA Center) heeft diverse AI-functies om problemen te herkennen voordat gebruikers er last van hebben, de oplostijd te verkorten en de prestaties en beveiliging van het netwerk te verbeteren.

| Functie | Wat het doet |
|---|---|
| **AI Network Analytics** | Stelt met AI het basisgedrag (baseline) van het netwerk vast. Geeft inzichten en aanbevelingen voor optimalisatie. Bewaakt het netwerk continu om anomalieën te voorspellen en te detecteren. |
| **Machine Reasoning Engine (MRE)** | Voert met AI een root-cause analyse uit bij netwerkproblemen. Stelt oplossingen voor of voert automatisch corrigerende acties uit zonder handmatige ingreep. Beperkt downtime door problemen sneller te vinden en op te lossen dan traditionele methoden. |
| **AI Endpoint Analytics** | Identificeert en classificeert apparaten op het netwerk en geeft gedetailleerd zicht. Detecteert onbevoegde apparaten of ongebruikelijk gedrag. Vereenvoudigt onboarding door profilering en segmentatie te automatiseren. |
| **AI-Enhanced Radio Resource Management (RRM)** | Optimaliseert de prestaties van draadloze netwerken door radio-instellingen dynamisch aan te passen. Gebruikt AI om belasting te verdelen, interferentie te beperken en de dekking over access points te verbeteren. |

## Onthoud

- **AI** gebruikt computers om intelligentie te simuleren (patroonherkenning, leren, problemen oplossen).
- **ML** is een deelgebied van AI dat automatisch leert van data zonder expliciete programmering.
  - **Supervised**: getraind op gelabelde data.
  - **Unsupervised**: getraind op ongelabelde data om patronen of groepen te vinden.
  - **Reinforcement**: leert via beloningen en straffen door te interacteren met een omgeving.
  - **Deep learning**: ML met neurale netwerken met meerdere lagen voor grote datasets en complexe taken.
- **Predictive AI** voorspelt toekomstige uitkomsten of trends op basis van historische data (traffic forecasting, dreigingsdetectie, predictive maintenance).
- **Generative AI** maakt nieuwe content uit geleerde patronen (configuratiegeneratie, troubleshooting, scriptgeneratie).
- **Cisco Catalyst Center** heeft AI Network Analytics, Machine Reasoning Engine (MRE), AI Endpoint Analytics en AI-Enhanced RRM.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 59: AI en machine learning, uitleg](https://www.youtube.com/watch?v=Fn_kAv35W5A)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
