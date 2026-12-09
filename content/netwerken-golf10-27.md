---
id: smokeping-latency-historie
title: Vertraging en pakketverlies over langere tijd volgen met Smokeping
category: netwerken
subcategory: Monitoring
description: Legt uit hoe Smokeping met herhaalde metingen naar doelen een grafiek van vertraging, spreiding en verlies maakt, hoe je de grafiek leest en hoe je doelen configureert.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Smokeping]
tags: [smokeping, latency, jitter, pakketverlies, fping, historie, grafiek, targets, wan-monitoring]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Smokeping-documentatie | https://oss.oetiker.ch/smokeping/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aantonen wanneer en hoe vaak een verbinding traag is of pakketten verliest, bijvoorbeeld als bewijs richting een provider.

## Werking

Smokeping stuurt periodiek een reeks pings (standaard 20 per 5 minuten) naar elk doel en slaat de mediane vertraging, de spreiding en het verlies op.

## De grafiek lezen

- **Lijn:** de mediane vertraging.
- **Grijze "rook" rond de lijn:** de spreiding van alle metingen. Veel rook betekent wisselende vertraging (jitter).
- **Kleur van de lijn:** het pakketverlies (groen is geen verlies; andere kleuren betekenen oplopend verlies).

## Doelen instellen

Op Debian/Ubuntu: `/etc/smokeping/config.d/Targets`:

```text
*** Targets ***
probe = FPing
menu = Top
title = Netwerkmetingen

+ Intern
menu = Intern
title = Interne doelen

++ CoreSwitch
host = 10.0.0.1

+ Extern
menu = Extern
title = Internet

++ ProviderGateway
host = 203.0.113.1

++ DNSQuad9
host = 9.9.9.9
```

```bash
sudo systemctl restart smokeping
```

## Slimme keuze van doelen

Meet in lagen: eigen gateway, de gateway van de provider, een paar doelen op internet. Zo zie je waar het probleem begint.

## Controle achteraf

- Na een uur staan er voor elk doel grafieken; vergelijk drukke en rustige tijden.
---
id: uptime-kuma-eenvoudige-beschikbaarheidsmonitoring
title: Uptime Kuma: eenvoudige beschikbaarheidsmonitoring voor websites en diensten
category: netwerken
subcategory: Monitoring
description: Laat zien hoe je Uptime Kuma met Docker start en monitors toevoegt voor HTTP(S), TCP-poorten, ping, DNS en certificaatverloop, met meldingen bij uitval.
kind: procedure
platform: Linux, Docker
difficulty: beginner
tech: [Netwerken, Monitoring, Docker]
tags: [uptime-kuma, beschikbaarheid, http-monitor, tcp-monitor, certificaatverloop, meldingen, statuspagina, docker, self-hosted]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Uptime Kuma | https://github.com/louislam/uptime-kuma | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel en zonder groot monitoringsysteem weten wanneer een website, server of dienst onbereikbaar is.

## Starten met Docker

```bash
docker run -d --restart=always -p 3001:3001 \
  -v uptime-kuma:/app/data --name uptime-kuma louislam/uptime-kuma:1
```

Open daarna `http://<server>:3001` en maak een beheeraccount aan. Zet er in productie een reverse proxy met HTTPS voor.

## Soorten monitors

| Type | Controleert |
| --- | --- |
| HTTP(S) | Statuscode, optioneel een woord op de pagina, en certificaatverloop |
| TCP-poort | Of een poort open is (bijvoorbeeld 3389 of 443) |
| Ping | Bereikbaarheid via ICMP |
| DNS | Of een naam het verwachte antwoord geeft |
| Push | Een script of taak meldt zich periodiek; blijft dat uit, dan volgt een melding |

## Meldingen

Koppel meldingen via e-mail, Teams, Slack, Telegram of andere kanalen. Stel per monitor in na hoeveel mislukte pogingen een melding volgt, zodat één verloren meting geen alarm geeft.

## Let op

- Uptime Kuma meet vanaf één plek. Ligt die server of zijn verbinding plat, dan lijkt alles uit te liggen. Monitor de monitor (bijvoorbeeld met een tweede instantie of een externe dienst).
- Statuspagina's kunnen publiek zijn; zet er geen interne namen of adressen op.

## Controle achteraf

- Zet tijdelijk een testdienst uit en controleer dat de melding binnen de verwachte tijd binnenkomt.
---
id: alertdrempels-instellen-zonder-alarmmoeheid
title: Alertdrempels instellen zonder alarmmoeheid
category: netwerken
subcategory: Monitoring
description: Geeft richtlijnen voor het kiezen van drempels, wachttijden en prioriteiten in netwerkmonitoring, zodat echte problemen opvallen en het team niet overspoeld wordt door onbelangrijke meldingen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Beheer]
tags: [alerting, drempelwaarde, alarmmoeheid, hysterese, prioriteit, escalatie, dependencies, monitoring, meldingen]
wp: [B1-K2-W1, P2-K2-W2, B1-K3-W2]
status: general
source: Google SRE Book | https://sre.google/sre-book/monitoring-distributed-systems/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een monitoringsysteem dat waarschuwt als er iets moet gebeuren, en verder stil blijft.

## Principes

1. **Elke melding vraagt om actie.** Als er niets te doen is, is het geen melding maar informatie voor een dashboard.
2. **Meld symptomen, niet alleen oorzaken.** "Website onbereikbaar" is belangrijker dan "CPU van switch 70 %".
3. **Gebruik wachttijden.** Een interface die 30 seconden wegvalt bij een herstart is geen storing; een melding na 3 opeenvolgende mislukte metingen voorkomt valse alarmen.
4. **Gebruik hysterese.** Waarschuw bij 90 % schijfgebruik, maar meld het pas als opgelost onder 85 %, zodat de melding niet aan en uit flapt.
5. **Gebruik afhankelijkheden.** Valt de kernswitch uit, meld dan alleen die, niet alle 200 apparaten erachter.

## Prioriteiten

| Prioriteit | Voorbeeld | Reactie |
| --- | --- | --- |
| Kritiek | Internetverbinding hoofdkantoor weg | Direct, ook buiten kantooruren |
| Hoog | Redundante link uitgevallen (nog geen impact) | Zelfde werkdag |
| Laag | Certificaat verloopt over 30 dagen | Inplannen |
| Info | Herstart van een access point | Alleen in logboek of dashboard |

## Periodiek bijstellen

Bekijk maandelijks welke meldingen het vaakst kwamen en of er actie op volgde. Meldingen waar nooit iets mee gebeurt: drempel aanpassen of verwijderen.

## Controle achteraf

- Tel het aantal meldingen per week voor en na het bijstellen, en controleer dat er geen echte storing is gemist.
---
id: bandbreedte-95e-percentiel-meten
title: Het 95e percentiel: hoe bandbreedte vaak wordt gemeten en gefactureerd
category: netwerken
subcategory: Monitoring
description: Legt uit wat het 95e percentiel van bandbreedtegebruik is, hoe je het berekent uit metingen van 5 minuten en waarom het geschikter is voor capaciteitsplanning dan piekwaarden of gemiddelden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Capaciteit]
tags: [95e-percentiel, burstable-billing, bandbreedte, capaciteitsplanning, snmp-tellers, gemiddelde, piek, facturering, monitoring]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bandbreedtegebruik op een eerlijke manier samenvatten, voor een capaciteitsadvies of om een factuur van een datacenter of provider te controleren.

## Berekening

1. Meet het gebruik elke 5 minuten (uit SNMP-tellers). Een maand geeft ongeveer 8.640 metingen.
2. Sorteer alle metingen van laag naar hoog.
3. Gooi de hoogste 5 % weg (ongeveer 432 metingen, samen ongeveer 36 uur).
4. De hoogste overgebleven waarde is het 95e percentiel.

## Waarom niet piek of gemiddelde

| Maat | Probleem |
| --- | --- |
| Piek | Eén korte uitschieter (back-up, update) bepaalt alles |
| Gemiddelde | Verbergt drukke momenten waarin gebruikers wel last hebben |
| 95e percentiel | Negeert korte uitschieters, toont het structurele drukke gebruik |

## Toepassingen

- **Facturering (burstable):** je betaalt voor het 95e percentiel; korte pieken zijn "gratis".
- **Capaciteitsplanning:** komt het 95e percentiel boven circa 70–80 % van de lijncapaciteit, dan wordt het tijd om uit te breiden.

## Let op

Bij metingen van 5 minuten vallen korte pieken (microbursts van milliseconden) weg. Pakketverlies kan dus optreden terwijl de grafiek rustig lijkt.

## Controle achteraf

- Bereken voor een drukke uplink het 95e percentiel per maand en vergelijk het met de capaciteit.
---
id: oxidized-configuratie-back-up-netwerk
title: Automatische configuratieback-ups van netwerkapparatuur met Oxidized
category: netwerken
subcategory: Automatisering
description: Laat zien hoe Oxidized configuraties van switches, routers en firewalls ophaalt, in Git bewaart en wijzigingen zichtbaar maakt, met een voorbeeldconfiguratie en aandachtspunten voor wachtwoorden.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Automatisering, Back-up, Git]
tags: [oxidized, configuratieback-up, git, router-db, versiebeheer, diff, rancid, netwerkautomatisering, ssh]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: Oxidized | https://github.com/ytti/oxidized | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke dag automatisch een back-up van alle netwerkconfiguraties, met een overzicht van wat er is veranderd.

## Werking

Oxidized logt periodiek in op elk apparaat (SSH), haalt de configuratie op en slaat die op in een Git-repository. Elke wijziging wordt een commit, zodat je verschillen kunt bekijken en terug kunt.

## Apparatenlijst

`~/.config/oxidized/router.db`:

```text
sw-kern-01:ios
sw-verd1-01:ios
fw-01:fortios
```

## Configuratie (deel)

`~/.config/oxidized/config`:

```yaml
username: oxidized
password: VERVANG_DOOR_WACHTWOORD
model: ios
interval: 86400
source:
  default: csv
  csv:
    file: ~/.config/oxidized/router.db
    delimiter: !ruby/regexp /:/
    map:
      name: 0
      model: 1
output:
  default: git
  git:
    user: oxidized
    email: oxidized@example.nl
    repo: ~/.config/oxidized/configs.git
```

## Aandachtspunten

- Gebruik een eigen account met **alleen leesrechten** op de apparaten.
- Bewaar het configuratiebestand met beperkte rechten (`chmod 600`).
- Configuraties bevatten gehashte wachtwoorden en soms gedeelde sleutels: beveilig de Git-repository net zo goed als de apparaten.
- Laat meldingen sturen bij een wijziging, zodat ongeplande wijzigingen opvallen.

## Controle achteraf

```bash
git -C ~/.config/oxidized/configs.git log --oneline | head
```

- Voor elk apparaat staat een recente versie in de repository, en een testwijziging verschijnt na de volgende ronde als nieuwe commit.
---
id: configuratiedrift-detecteren-netwerk
title: Configuratiedrift in netwerkapparatuur opsporen en voorkomen
category: netwerken
subcategory: Automatisering
description: Legt uit hoe configuraties van gelijke apparaten in de loop van de tijd uit elkaar groeien, welke risico's dat geeft en hoe je met een gouden standaard, back-upvergelijking en automatisering drift opspoort en voorkomt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Automatisering, Beheer]
tags: [configuratiedrift, golden-config, compliance, diff, ansible, standaardisatie, change-management, audit, netwerkbeheer]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ervoor zorgen dat alle switches en routers volgens dezelfde standaard zijn ingericht.

## Hoe drift ontstaat

- Snelle aanpassing tijdens een storing die nooit wordt teruggedraaid of doorgevoerd op de andere apparaten.
- Verschillende beheerders met eigen gewoontes.
- Nieuwe standaard (bijvoorbeeld extra logging) die alleen op nieuwe apparaten wordt toegepast.

## Risico's

- Een beveiligingsinstelling ontbreekt op een paar apparaten.
- Storingen zijn lastig te verklaren omdat apparaten zich verschillend gedragen.
- Audits en changes kosten meer tijd.

## Opsporen

1. Leg een **gouden standaard** vast: de verplichte regels voor elk type apparaat (NTP, syslog, AAA, SNMP, bannerteksten, uitgeschakelde diensten).
2. Vergelijk de configuratieback-ups automatisch met die standaard, bijvoorbeeld met een script of de compliancefunctie van een beheerplatform.
3. Rapporteer afwijkingen per apparaat.

Eenvoudig voorbeeld met grep over back-ups:

```bash
for f in configs/*; do
  grep -q "^ntp server 10.0.99.20" "$f" || echo "$f: NTP-server ontbreekt"
  grep -q "^logging host 10.0.99.30" "$f" || echo "$f: syslog ontbreekt"
done
```

## Voorkomen

- Wijzigingen via sjablonen en automatisering (bijvoorbeeld Ansible) in plaats van met de hand.
- Elke wijziging via een change, inclusief de vraag "moet dit ook op andere apparaten?".

## Controle achteraf

- Het afwijkingsrapport is leeg, of elke afwijking heeft een gedocumenteerde reden.
