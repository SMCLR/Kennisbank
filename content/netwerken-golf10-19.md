---
id: default-deny-regelbasis-opbouwen
title: Een firewallregelbasis opbouwen volgens default deny
category: netwerken
subcategory: Firewall
description: Een werkwijze om een nieuwe firewallregelset op te zetten waarin alles standaard wordt geweigerd en alleen expliciet benodigd verkeer is toegestaan, met een vaste volgorde, naamgeving en logging.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Firewall, Beveiliging]
tags: [default-deny, regelbasis, least-privilege, regelvolgorde, firewallbeleid, logging, toegangsmatrix, segmentatie, naamgeving]
wp: [B1-K2-W2, P2-K2-W1, B1-K3-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een firewall inrichten die alleen toestaat wat echt nodig is, en die over een jaar nog te begrijpen is.

## Stap 1: toegangsmatrix

Maak eerst een tabel: welke bron mag welke bestemming bereiken met welke dienst?

| Van | Naar | Dienst | Reden |
| --- | --- | --- | --- |
| Kantoor-VLAN | Fileserver | SMB (445) | Bestanden |
| Kantoor-VLAN | Internet | HTTP/HTTPS | Werken |
| Beheer-VLAN | Alle switches | SSH (22) | Beheer |
| Gasten | Internet | HTTP/HTTPS, DNS | Gastgebruik |

## Stap 2: vaste volgorde van regels

1. Bescherming van de firewall zelf (beheer alleen vanaf het beheer-VLAN).
2. Expliciete blokkades (bijvoorbeeld bekende kwaadaardige adressen).
3. Toegestane verbindingen uit de matrix, van specifiek naar algemeen.
4. **Laatste regel: alles weigeren en loggen.**

Antwoordverkeer hoeft niet apart te worden toegestaan: een stateful firewall laat dat automatisch door.

## Stap 3: objecten en naamgeving

Gebruik objecten en groepen (bijvoorbeeld `NET_KANTOOR`, `SRV_FILESERVERS`, `SVC_SMB`) in plaats van losse IP-adressen. Geef elke regel een naam die de reden beschrijft en koppel er een ticketnummer aan.

## Stap 4: testen

Test elke regel uit de matrix, en test ook wat **niet** mag. Controleer in het log dat geweigerde pogingen zichtbaar zijn.

## Veelvoorkomende fouten

- Een `any-any`-regel "voor nu" die nooit meer weggaat.
- Een regel voor DNS naar internet voor alle clients, terwijl alleen de interne DNS-server naar buiten hoeft.

## Controle achteraf

- De laatste regel is een `deny` met logging, en elke andere regel staat in de toegangsmatrix.
---
id: stateless-acl-versus-stateful-firewall
title: Stateless ACL of stateful firewall: het verschil en de gevolgen voor je regels
category: netwerken
subcategory: Firewall
description: Legt uit hoe een stateless access-list elk pakket los beoordeelt en een stateful firewall verbindingen bijhoudt, wat dat betekent voor antwoordverkeer en wanneer je welke gebruikt.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Firewall, ACL, Beveiliging]
tags: [stateless, stateful, acl, connection-tracking, antwoordverkeer, established, router, firewall, regels]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een ACL op een router andere regels nodig heeft dan een firewall voor hetzelfde verkeer.

## Stateless (zoals een standaard router-ACL)

Elk pakket wordt los beoordeeld op bron, bestemming, protocol en poort. De router onthoudt niets.

Gevolg: als een pc een website opvraagt, moet je **ook** het antwoord van de webserver toestaan (van poort 443 naar een willekeurige hoge poort). Dat opent een breed gat.

## Stateful (firewall)

De firewall houdt een tabel bij van actieve verbindingen. Is een uitgaande verbinding toegestaan, dan wordt het bijbehorende antwoord automatisch doorgelaten. Een ongevraagd pakket van buiten wordt geweigerd.

## Vergelijking

| | Stateless ACL | Stateful firewall |
| --- | --- | --- |
| Antwoordverkeer | Apart toestaan | Automatisch |
| Bescherming tegen ongevraagd verkeer | Beperkt | Goed |
| Geheugen en rekenkracht | Laag | Hoger (tabel met verbindingen) |
| Asymmetrische routes | Geen probleem | Verkeer wordt geweigerd als het antwoord een andere weg neemt |

Op Cisco kan een extended ACL met het sleutelwoord `established` TCP-antwoordverkeer herkennen aan de ACK-vlag. Dat is een benadering, geen echte stateful controle.

## Wanneer welke

- **Stateless ACL:** eenvoudige filters op routers en switches, bescherming van beheerinterfaces, filteren op zeer hoge snelheid.
- **Stateful firewall:** de grens met internet, tussen zones met verschillend vertrouwen.

## Controle achteraf

- Kun je uitleggen waarom een firewall verkeer laat vallen als heen- en terugverkeer via verschillende firewalls lopen?
---
id: egress-filtering-uitgaand-verkeer-beperken
title: Egress filtering: uitgaand verkeer beperken tot wat nodig is
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit waarom je niet alleen inkomend maar ook uitgaand verkeer filtert, welke regels je als eerste toepast (DNS, SMTP, beheerprotocollen) en hoe je dat invoert zonder het werk te verstoren.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Firewall, Beveiliging, DNS]
tags: [egress-filtering, uitgaand-verkeer, dns-poort-53, smtp-poort-25, malware, exfiltratie, proxy, least-privilege, firewall]
wp: [B1-K2-W2, P2-K2-W1, B1-K3-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het moeilijker maken voor malware om contact te leggen met een aanvaller of gegevens naar buiten te sturen.

## Waarom

Veel netwerken staan alles naar buiten toe. Een besmet apparaat kan dan via elke poort communiceren. Met beperkingen op uitgaand verkeer valt veel van dat verkeer op of wordt het tegengehouden.

## Eerste regels met veel effect

| Regel | Reden |
| --- | --- |
| DNS (53) naar buiten alleen vanaf de interne DNS-servers | Clients kunnen DNS-filtering niet omzeilen; DNS-tunneling valt op |
| SMTP (25) naar buiten alleen vanaf de mailserver of het relay | Besmette pc's kunnen geen spam versturen |
| Beheerprotocollen (SSH, RDP, SMB) naar internet blokkeren | Zelden nodig, vaak misbruikt |
| Servers alleen naar bekende bestemmingen (updates, API's) | Servers hoeven zelden vrij op internet |

## Invoeren zonder storing

1. Log eerst uitgaand verkeer per poort en bron, een paar weken lang.
2. Maak regels voor wat legitiem nodig is.
3. Zet de blokkade eerst in een meldmodus of op een testgroep.
4. Communiceer met gebruikers en maak een aanvraagproces voor uitzonderingen.

## Aandachtspunt

Webverkeer (443) blijft meestal open. Voor controle daarop is een proxy of webfilter nodig.

## Controle achteraf

- Test vanaf een werkplek: `Test-NetConnection 8.8.8.8 -Port 53` moet mislukken, terwijl interne DNS werkt.
- Volg het log op geweigerde uitgaande verbindingen; onverwachte bronnen zijn een onderzoekspunt.
---
id: geoblocking-ip-reputatielijsten
title: Geoblocking en IP-reputatielijsten: nut en grenzen
category: netwerken
subcategory: Firewall
description: Legt uit hoe firewalls verkeer op basis van land of reputatie van IP-adressen blokkeren, wat dat oplevert tegen scans en aanvallen en waarom het geen volledige bescherming is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Firewall, Beveiliging]
tags: [geoblocking, ip-reputatie, threat-intelligence, blocklist, landfilter, vpn, fout-positief, firewall, aanvalsoppervlak]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen of geoblocking of reputatielijsten zinvol zijn voor een organisatie, en ze verstandig inzetten.

## Wat het is

- **Geoblocking:** verkeer weigeren van (of naar) IP-adressen die volgens een database bij een bepaald land horen.
- **Reputatielijsten:** lijsten met adressen die bekendstaan als bron van aanvallen, spam of botnets. Leveranciers werken die automatisch bij.

## Wat het oplevert

- Minder ruis in de logs door massale scans.
- Kleiner aanvalsoppervlak voor diensten die alleen in een paar landen gebruikt worden (bijvoorbeeld een VPN-toegang voor Nederlandse medewerkers).

## Grenzen

- Aanvallers gebruiken VPN's, cloudservers en overgenomen apparaten in toegestane landen.
- Landdatabases zijn niet altijd juist; adressen wisselen van eigenaar.
- Medewerkers op reis of klanten in het buitenland worden geblokkeerd.
- Reputatielijsten bevatten soms gedeelde adressen (zoals cloudproviders), waardoor legitiem verkeer wordt tegengehouden.

## Verstandig inzetten

1. Gebruik het als extra laag, naast sterke authenticatie en patching.
2. Pas het toe op specifieke diensten (VPN, beheerportalen), niet zomaar op al het verkeer.
3. Maak een procedure voor uitzonderingen (bijvoorbeeld een dienstreis).
4. Log geblokkeerde verbindingen om fout-positieven te kunnen vinden.

## Controle achteraf

- Bekijk na een week de logs: hoeveel verbindingen zijn tegengehouden en zijn er klachten van legitieme gebruikers?
---
id: suricata-ids-span-poort-inrichten
title: Suricata als IDS op een SPAN-poort: eerste inrichting en test
category: netwerken
subcategory: Netwerkbeveiliging
description: Laat zien hoe je Suricata op Linux installeert, de juiste interface en het thuisnetwerk instelt, regels bijwerkt met suricata-update en met een onschuldig testverzoek controleert dat er meldingen ontstaan.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Suricata, IDS]
tags: [suricata, ids, span, mirror-poort, suricata-update, eve-json, fast-log, home-net, et-open]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W1]
status: general
source: Suricata-documentatie | https://docs.suricata.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verdacht netwerkverkeer zichtbaar maken door een kopie van het verkeer te laten analyseren, zonder het verkeer zelf te beïnvloeden.

## Opzet

1. Stel op de switch een SPAN- of mirrorpoort in die het verkeer van de uplink kopieert.
2. Sluit een tweede netwerkkaart van de Linux-machine (bijvoorbeeld `eth1`) aan op die poort. Geef die kaart geen IP-adres.

## Installeren en instellen

```bash
sudo apt install suricata
sudo nano /etc/suricata/suricata.yaml
```

Pas aan:

```yaml
vars:
  address-groups:
    HOME_NET: "[10.0.0.0/8,192.168.0.0/16]"
af-packet:
  - interface: eth1
```

## Regels bijwerken en starten

```bash
sudo suricata-update
sudo suricata -T -c /etc/suricata/suricata.yaml
sudo systemctl restart suricata
```

`-T` test de configuratie zonder te starten.

## Testen

Vanaf een client in het gemonitorde netwerk:

```bash
curl http://testmynids.org/uid/index.html
```

Dit levert een onschuldig antwoord op dat lijkt op uitvoer van het commando `id`. Met de standaard regelset hoort Suricata daarop een melding te geven:

```bash
sudo tail -f /var/log/suricata/fast.log
```

Gedetailleerde gebeurtenissen staan in `/var/log/suricata/eve.json`, geschikt om in een SIEM in te lezen.

## Controle achteraf

- Er verschijnt een melding voor het testverzoek.
- Controleer met `suricatasc -c "iface-stat eth1"` of in de statistieken dat er pakketten binnenkomen en weinig worden weggegooid.
---
id: zeek-netwerkmonitoring-concept
title: Zeek: netwerkverkeer omzetten in leesbare logboeken
category: netwerken
subcategory: Analyse en monitoring
description: Legt uit hoe Zeek passief verkeer analyseert en per protocol logbestanden maakt (verbindingen, DNS, HTTP, TLS), hoe dat verschilt van een IDS met handtekeningen en waarvoor beheerders en analisten het gebruiken.
kind: concept
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Zeek, Monitoring, Beveiliging]
tags: [zeek, conn-log, dns-log, ssl-log, netwerkmonitoring, threat-hunting, passief, ids, metadata]
wp: [B1-K2-W1, P2-K2-W1, B1-K3-W1]
status: general
source: Zeek-documentatie | https://docs.zeek.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat Zeek toevoegt aan netwerkmonitoring, naast firewall-logs en een IDS.

## Wat Zeek doet

Zeek luistert (net als een IDS) op een mirrorpoort, maar zoekt niet in de eerste plaats naar bekende aanvallen. Het beschrijft **wat er gebeurde** in gestructureerde logbestanden:

| Log | Inhoud |
| --- | --- |
| `conn.log` | Elke verbinding: bron, doel, poort, duur, hoeveelheid data |
| `dns.log` | Elke DNS-vraag en elk antwoord |
| `http.log` | Webverzoeken: host, URL, user-agent, statuscode |
| `ssl.log` | TLS-verbindingen: servernaam (SNI), versie, certificaat |
| `files.log` | Bestanden die over het netwerk gingen, met hashes |

## Verschil met Suricata en Snort

- **IDS met handtekeningen** zegt: "dit pakket lijkt op aanval X."
- **Zeek** zegt: "deze pc maakte om 03:12 verbinding met dat adres en verstuurde 2 GB."

Beide vullen elkaar aan; ze worden vaak samen gebruikt.

## Toepassingen

- Een incident achteraf reconstrueren: met wie communiceerde een besmette pc?
- Afwijkingen vinden: ongewoon veel DNS-vragen (DNS-tunneling), verbindingen met verlopen certificaten, onverwachte protocollen.
- Inzicht in het netwerk: welke diensten worden echt gebruikt?

## Let op

Zeek-logs bevatten veel informatie over gebruikers (bezochte domeinen, bestandsnamen). Stel bewaartermijnen en toegang vast volgens het privacybeleid.

## Controle achteraf

- Bekijk na installatie `conn.log` en controleer of verkeer van alle verwachte netwerken erin voorkomt.
