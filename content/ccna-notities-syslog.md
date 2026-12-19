---
id: ccna-notitie-syslog
title: "Syslog: berichtformaat, severity-niveaus en configuratie"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe Syslog gebeurtenissen op netwerkapparaten logt, wat de acht severity-niveaus zijn, waar logs naartoe gaan en hoe je logging instelt en verschilt van SNMP.
kind: concept
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [Syslog, severity, logging, terminal monitor]
tags: [ccna, cursusnotities, syslog, logging, severity, facility, terminal monitor, logging synchronous, UDP 514]
wp: [B1-K2-W1]
related: [ccna-notitie-snmp, ccna-notitie-ssh, ccna-notitie-ntp, ccna-notitie-intro-to-cli]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Syslog is een industriestandaard protocol voor het loggen van berichten. Netwerkapparaten gebruiken het om gebeurtenissen vast te leggen, zoals:

- Wijzigingen in de interfacestatus (up / down)
- Wijzigingen in de OSPF-neighbor-status (up / down)
- Herstarts van het systeem
- Enzovoort

De berichten kunnen op de CLI worden getoond, in het RAM van het apparaat worden bewaard of naar een externe Syslog-server worden gestuurd. Logs zijn onmisbaar bij troubleshooting en bij het uitzoeken van de oorzaak van incidenten.

Syslog en SNMP worden allebei gebruikt voor monitoring en troubleshooting. Ze vullen elkaar aan, maar hun functionaliteit verschilt.

## Syslog-berichtformaat

```text
seq: time stamp: %facility-severity-MNEMONIC:description
```

> [!INFO] De velden `seq` en `time stamp` worden wel of niet getoond, afhankelijk van de configuratie van het apparaat.

| Veld | Betekenis |
|---|---|
| seq | Een volgnummer dat de volgorde van berichten aangeeft |
| time stamp | Het tijdstip waarop het bericht is gegenereerd |
| facility | Een waarde die aangeeft welk proces op het apparaat het bericht genereerde |
| severity | Een nummer dat de ernst van de gebeurtenis aangeeft |
| MNEMONIC | Een korte code die aangeeft wat er gebeurde |
| description | Gedetailleerde informatie over de gebeurtenis |

### Severity-niveaus

De niveaus en trefwoorden komen uit de officiële RFC voor Syslog. Voor de CCNA-certificering moet je ze uit je hoofd kennen.

| Niveau | Trefwoord | Betekenis |
|---|---|---|
| 0 | Emergency | Systeem onbruikbaar |
| 1 | Alert | Direct ingrijpen nodig |
| 2 | Critical | Kritieke situatie |
| 3 | Error | Foutmelding |
| 4 | Warning | Waarschuwing |
| 5 | Notification | Normale maar belangrijke gebeurtenis |
| 6 | Informational | Informatief |
| 7 | Debugging | Debug-berichten |

> [!TIP] Ezelsbruggetje (Engels): (E)very (A)wesome (C)isco (E)ngineer (W)ill (N)eed (I)ce cream (D)aily. De beginletters volgen de niveaus 0 tot en met 7.

## Logging-locaties

| Locatie | Gedrag |
|---|---|
| Console line | Berichten verschijnen op de CLI als je via de console-poort bent verbonden. Standaard worden alle berichten (niveau 0-7) getoond |
| Buffer | Berichten worden in RAM bewaard. Standaard alle niveaus (0-7) |
| VTY lines | Berichten verschijnen op de CLI bij verbindingen via Telnet of SSH. Standaard uitgeschakeld |
| Externe server | Je kunt het apparaat berichten laten sturen naar een externe Syslog-server |

> [!INFO] Syslog-servers luisteren op **UDP-poort 514**.

## Syslog-configuratie

De bron toont de configuratie als afbeelding. Typische commando's:

```cisco
R1(config)# logging console 7
R1(config)# logging buffered 7
R1(config)# logging monitor 7
R1(config)# logging host 192.168.1.100
R1(config)# logging trap 6
```

- Een opgegeven `level` werkt vanaf het gekozen niveau omhoog tot niveau 0 (Emergency). Dus `logging console 4` toont de niveaus 0 tot en met 4.
- Bij het kiezen van een niveau mag je het nummer of het trefwoord uit de severity-tabel gebruiken.

### Terminal monitor

Ook als `logging monitor level` is ingesteld, worden Syslog-berichten standaard niet getoond bij een verbinding via Telnet of SSH. Gebruik daarvoor:

```cisco
R1# terminal monitor
```

> [!LET OP] Je moet dit commando elke keer opnieuw geven als je via Telnet of SSH verbinding maakt met het apparaat.

### Logging synchronous

Standaard kan een logbericht je onderbreken terwijl je een commando typt. Je invoer raakt dan door het bericht heen geschreven.

Met `logging synchronous` op de juiste line voorkom je dat. Als je typen door een bericht wordt onderbroken, wordt er een nieuwe regel afgedrukt en blijft je invoer netjes bewaard.

```cisco
R1(config)# line console 0
R1(config-line)# logging synchronous
```

### Service timestamps en sequence numbers

Met de volgende commando's voeg je tijdstempels en volgnummers toe aan de berichten:

```cisco
R1(config)# service timestamps log datetime
R1(config)# service sequence-numbers
```

## Syslog versus SNMP

| Aspect | Syslog | SNMP |
|---|---|---|
| Doel | Berichten loggen | Informatie ophalen en ordenen over beheerde apparaten |
| Werking | Gebeurtenissen worden ingedeeld op facility en severity en gelogd | Server gebruikt `Get` om te vragen en `Set` om variabelen te wijzigen |
| Gebruik | Systeembeheer, analyse en troubleshooting | IP-adressen, interfacestatus, temperatuur, CPU-gebruik, enzovoort |
| Richting | Berichten gaan van apparaat naar server | Server kan actief opvragen en wijzigen |

De Syslog-server kan zelf niets actief ophalen (zoals SNMP `get`) en geen variabelen wijzigen (zoals SNMP `set`).

## Onthoud

- Syslog logt gebeurtenissen op netwerkapparaten; poort UDP 514 voor de server.
- Formaat: `seq: time stamp: %facility-severity-MNEMONIC:description`.
- Severity 0 (Emergency) tot 7 (Debugging); leer de lijst uit je hoofd.
- Standaard staan console en buffer op niveau 0-7; VTY-logging staat uit.
- `terminal monitor` is nodig voor logs via Telnet of SSH, bij elke sessie.
- `logging synchronous` voorkomt dat logberichten je invoer verstoren.
- Syslog en SNMP vullen elkaar aan.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 41: Syslog, uitleg](https://www.youtube.com/watch?v=RaQPSKQ4J5A)
- [Dag 41: lab, Syslog](https://www.youtube.com/watch?v=-R_CYM6Wm-Y)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
