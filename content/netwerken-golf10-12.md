---
id: dns-open-resolver-amplificatie-controleren
title: Is jouw DNS-server een open resolver? Controleren en dichtzetten
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit waarom een DNS-server die recursieve vragen van iedereen beantwoordt misbruikt wordt voor amplificatie-aanvallen, hoe je dat test en hoe je recursie beperkt op BIND, Unbound en Windows DNS.
kind: troubleshooting
platform: Windows Server, Linux
difficulty: gevorderd
tech: [Netwerken, DNS, Beveiliging, DDoS]
tags: [open-resolver, dns-amplificatie, recursie, allow-recursion, access-control, ddos, rate-limiting, rrl, dns-beveiliging]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W1]
status: general
source: IETF RFC 5358 | https://datatracker.ietf.org/doc/html/rfc5358 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een eigen DNS-server vanaf internet wordt gebruikt om anderen aan te vallen.

## Het probleem

Een aanvaller stuurt kleine DNS-vragen met een vervalst bronadres (het adres van het slachtoffer). De open resolver stuurt grote antwoorden naar dat slachtoffer. Zo wordt het verkeer vele malen versterkt.

## Testen (vanaf een adres buiten je netwerk)

```bash
dig @203.0.113.53 www.example.com
```

Krijg je een antwoord met de vlag `ra` (recursion available) en een adres voor een domein dat niet van jou is, dan is de server een open resolver. Een gezaghebbende server mag alleen antwoorden voor zijn eigen zones.

## Dichtzetten

**BIND:**

```text
acl intern { 10.0.0.0/8; 192.168.0.0/16; localhost; };
options {
    allow-recursion { intern; };
    allow-query-cache { intern; };
};
```

**Unbound:**

```text
access-control: 0.0.0.0/0 refuse
access-control: 10.0.0.0/8 allow
```

**Windows DNS:** zet recursie uit op servers die alleen zones naar buiten publiceren (`Set-DnsServerRecursion -Enable $false`), of houd interne resolvers volledig achter de firewall.

## Aanvullend

- Scheid gezaghebbende DNS (naar buiten) van recursieve DNS (voor eigen clients).
- Zet response rate limiting aan op gezaghebbende servers.

## Controle achteraf

- Herhaal de test van buitenaf: je moet `REFUSED` krijgen voor andere domeinen.
- Interne clients moeten nog steeds alles kunnen opzoeken.
---
id: dns-dynamische-registratie-dhcp-ddns
title: Dynamische DNS-registratie door clients en DHCP (DDNS) en het opruimen van oude records
category: netwerken
subcategory: DNS-beheer
description: Legt uit hoe Windows-clients en de DHCP-server hun A- en PTR-records zelf in DNS zetten, welke instellingen daarbij horen en hoe aging en scavenging verouderde records opruimen.
kind: concept
platform: Windows Server
difficulty: gemiddeld
tech: [Netwerken, DNS, DHCP, Active Directory]
tags: [ddns, dynamische-update, secure-update, dhcp-optie-81, scavenging, aging, ptr-record, dnsupdateproxy, windows-dns]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een pc soms onder een oud IP-adres in DNS staat, en hoe je dat structureel voorkomt.

## Wie registreert

- **De client zelf:** een Windows-pc in het domein registreert zijn A-record (en vaak PTR) bij de DNS-server.
- **De DHCP-server:** kan namens de client registreren. Dat is nodig voor apparaten die het zelf niet doen. De client geeft zijn naam door via DHCP-optie 81.

In een AD-geïntegreerde zone staan meestal alleen **beveiligde updates** toe: alleen de eigenaar van een record mag het wijzigen.

## Waar het misgaat

- Een pc krijgt een nieuw adres, maar het oude record blijft staan omdat een ander account eigenaar is.
- Twee namen wijzen naar hetzelfde adres, omdat een oud record nooit is opgeruimd.

## Aging en scavenging

Elk dynamisch record krijgt een tijdstempel. Met **aging** en **scavenging** verwijdert de DNS-server records die lang niet zijn ververst (standaard 7 dagen no-refresh plus 7 dagen refresh).

```powershell
Get-DnsServerScavenging
Set-DnsServerZoneAging -Name "example.local" -Aging $true
Set-DnsServerScavenging -ScavengingState $true -ScavengingInterval 7.00:00:00
```

Zet scavenging pas aan na controle: statische records zonder tijdstempel blijven staan, maar foutief gemarkeerde records kunnen verdwijnen.

## Controle achteraf

- Vergelijk `Resolve-DnsName pc-naam` met het actuele adres van de pc.
- Controleer na een scavenging-ronde dat er geen servers of printers uit DNS zijn verdwenen.
---
id: idn-punycode-internationale-domeinnamen
title: Internationale domeinnamen (IDN) en Punycode, en het risico van lookalike-domeinen
category: netwerken
subcategory: DNS
description: Legt uit hoe domeinnamen met tekens als ü of é als xn---namen in DNS staan, hoe je ze omrekent en hoe aanvallers lookalike-domeinen met tekens uit andere schriften gebruiken voor phishing.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, Beveiliging]
tags: [idn, punycode, xn, unicode, homograaf, lookalike-domein, phishing, internationale-domeinnaam, dns]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: IETF RFC 5891 | https://datatracker.ietf.org/doc/html/rfc5891 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Herkennen wat een `xn--`-naam is, en lookalike-domeinen in phishingmeldingen kunnen uitleggen.

## Hoe het werkt

DNS kent alleen letters a–z, cijfers en het koppelteken. Een naam met andere tekens wordt omgezet naar **Punycode** met het voorvoegsel `xn--`:

```text
bücher.example  →  xn--bcher-kva.example
```

Omrekenen kan bijvoorbeeld met Python:

```bash
python3 -c "print('bücher.example'.encode('idna'))"
```

## Lookalike-domeinen (homografen)

Tekens uit verschillende schriften kunnen er hetzelfde uitzien. De Cyrillische `а` lijkt op de Latijnse `a`, maar is een ander teken. Een aanvaller registreert zo een naam die eruitziet als een bekend domein.

Browsers tonen de `xn--`-vorm in de adresbalk als een naam schriften mengt of verdacht is. Daarom kan een gebruiker een vreemde naam zien als hij een link volgt.

## Maatregelen

- Laat bij een verdachte link de werkelijke naam zien (kopiëren naar een teksteditor of de `xn--`-vorm opzoeken).
- Registreer voor belangrijke merken ook de voor de hand liggende varianten.
- Leer gebruikers om bij twijfel de site zelf in te typen of een bladwijzer te gebruiken.

## Controle achteraf

- Zoek een verdacht domein op met `dig` in de `xn--`-vorm en vergelijk met het echte domein.
---
id: dns-https-svcb-records
title: HTTPS- en SVCB-records in DNS: wat ze aankondigen en hoe je ze opvraagt
category: netwerken
subcategory: DNS
description: Legt uit hoe het HTTPS-recordtype een browser vooraf vertelt welke protocollen (zoals HTTP/3) en instellingen een website ondersteunt, en waarom je dit record vaak in captures en DNS-logs ziet.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, DNS, HTTP/3, TLS]
tags: [https-record, svcb, type65, alpn, http3, quic, ech, dns, browser]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 9460 | https://datatracker.ietf.org/doc/html/rfc9460 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom clients naast A- en AAAA-records ook een record van type HTTPS (65) opvragen, en wat erin staat.

## Wat het record doet

Een HTTPS-record geeft de browser vooraf informatie over de website:

- welke protocollen hij ondersteunt (`alpn`, bijvoorbeeld `h3` voor HTTP/3 over QUIC);
- eventueel IP-adressen (`ipv4hint`, `ipv6hint`);
- sleutels voor Encrypted Client Hello (`ech`).

Zo kan een browser direct HTTP/3 proberen in plaats van eerst via HTTP/2 te ontdekken dat het kan.

## Voorbeeld

```text
example.com.  3600  IN  HTTPS  1 . alpn="h3,h2" ipv4hint=203.0.113.10
```

Het HTTPS-record mag ook op de apex staan, in tegenstelling tot een CNAME. In *alias*-modus (prioriteit 0) verwijst het naar een andere naam.

## Opvragen

```bash
dig example.com HTTPS
```

```powershell
Resolve-DnsName example.com -Type 65
```

## Gevolgen voor beheer

- In DNS-logs zie je veel vragen van type HTTPS of 65. Dat is normaal browsergedrag.
- Een firewall die UDP 443 blokkeert terwijl het record `h3` aankondigt, kost een korte vertraging: de browser valt dan terug op TCP.

## Controle achteraf

- Controleer of het aangekondigde protocol ook echt werkt, bijvoorbeeld met `curl --http3` als je versie dat ondersteunt.
---
id: dns-round-robin-loadbalancing-beperkingen
title: DNS round robin als load balancing: hoe het werkt en waarom het beperkt is
category: netwerken
subcategory: DNS
description: Legt uit hoe meerdere A-records voor dezelfde naam verkeer verdelen, waarom daar geen healthcheck in zit en wanneer je beter een echte load balancer of GSLB gebruikt.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, DNS, Load balancing]
tags: [round-robin, dns-loadbalancing, meerdere-a-records, healthcheck, ttl, failover, gslb, load-balancer, beschikbaarheid]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 1794 | https://datatracker.ietf.org/doc/html/rfc1794 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bepalen of meerdere A-records voldoende zijn om een dienst over servers te verdelen.

## Werking

```text
app.example.com.  300  IN  A  192.0.2.11
app.example.com.  300  IN  A  192.0.2.12
```

De DNS-server geeft beide adressen terug, vaak in wisselende volgorde. Clients nemen meestal het eerste adres. Zo worden verbindingen ongeveer verdeeld.

## Beperkingen

- **Geen healthcheck:** valt server 2 uit, dan blijft DNS zijn adres uitdelen. Een deel van de gebruikers krijgt een fout.
- **Caching:** resolvers en clients bewaren het antwoord tot de TTL verloopt. Verdeling en wijzigingen gaan dus traag.
- **Ongelijke verdeling:** een grote organisatie achter één resolver krijgt hetzelfde antwoord voor veel gebruikers.
- **Sessies:** een gebruiker kan bij de volgende verbinding op een andere server komen. Sessiegegevens moeten dan gedeeld zijn.

## Wanneer is het voldoende

- Diensten waarbij clients zelf een volgend adres proberen bij een fout, zoals SMTP met meerdere MX-records of sommige API-clients.
- Als eenvoudige verdeling naast een echte healthcheck elders.

## Beter

Een load balancer (HAProxy, nginx, een cloud-load-balancer) of DNS met healthchecks (GSLB) haalt een uitgevallen server automatisch uit de verdeling.

## Controle achteraf

- Vraag de naam meerdere keren op met `dig app.example.com +short` en kijk of de volgorde wisselt.
- Zet één server uit en test hoe clients zich gedragen.
---
id: eigen-domein-registrar-nameservers-stappen
title: Een eigen domein inrichten: registrar, nameservers en de eerste records
category: netwerken
subcategory: DNS-beheer
description: Een stappenplan voor het registreren en inrichten van een domein, van keuze van registrar en DNS-provider tot A-, MX-, SPF-, DMARC- en CAA-records, DNSSEC en verlengen.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, DNS, E-mail]
tags: [domeinnaam, registrar, nameserver, dns-provider, mx-record, spf, dmarc, caa, dnssec]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuw domein voor een organisatie zo inrichten dat website en e-mail werken en het domein goed beschermd is.

## Stappen

1. **Registreer** het domein bij een registrar. Laat de organisatie zelf houder zijn, niet een medewerker of leverancier.
2. **Kies de DNS-provider.** Vaak is dat de registrar zelf, maar het kan ook een andere partij zijn. Stel bij de registrar de nameservers van die provider in.
3. **Website:** maak een A- en AAAA-record (of CNAME voor `www`).
4. **E-mail:** maak MX-records volgens de instructies van de mailprovider.
5. **E-mailbeveiliging:**

```text
example.nl.         TXT  "v=spf1 include:spf.mailprovider.example -all"
_dmarc.example.nl.  TXT  "v=DMARC1; p=none; rua=mailto:dmarc@example.nl"
```

Activeer ook DKIM bij de mailprovider. Begin DMARC met `p=none`, bekijk de rapporten en ga daarna naar `quarantine` of `reject`.

6. **CAA:** bepaal welke certificaatautoriteiten certificaten mogen uitgeven:

```text
example.nl.  CAA  0 issue "letsencrypt.org"
```

7. **DNSSEC** aanzetten als de provider dat ondersteunt.
8. **Beveiliging van het account:** meervoudige authenticatie bij registrar en DNS-provider, transfer lock aan.
9. **Verlenging:** automatisch verlengen en een gedeeld e-mailadres als contact, zodat waarschuwingen niet bij één persoon blijven hangen.

## Controle achteraf

```bash
dig NS example.nl +short
dig MX example.nl +short
dig TXT _dmarc.example.nl +short
```

- Stuur een testmail naar een extern adres en controleer de headers op SPF-, DKIM- en DMARC-pass.
