---
id: dns-cname-apex-alias-aname
title: Waarom een CNAME niet op het hoofddomein mag, en ALIAS/ANAME als oplossing
category: netwerken
subcategory: DNS
description: Legt uit waarom een CNAME-record niet op de apex (example.com zonder www) kan staan, welke alternatieven DNS-providers bieden (ALIAS, ANAME, CNAME flattening) en wat je kiest bij een website in de cloud.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, Cloud]
tags: [cname, apex, zone-apex, alias-record, aname, cname-flattening, soa, ns, website]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 1034 | https://datatracker.ietf.org/doc/html/rfc1034 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom de DNS-provider weigert om `example.com` als CNAME naar een cloudadres te laten wijzen, en hoe je het toch goed regelt.

## De regel

Een CNAME betekent: "deze naam is een alias, kijk bij die andere naam." Daarom mag op dezelfde naam **geen ander record** staan. Het hoofddomein (de apex) heeft altijd een SOA- en NS-records. Een CNAME op de apex is dus niet toegestaan.

```text
www.example.com.   CNAME  mijnsite.cloudprovider.net.   ; mag
example.com.       CNAME  mijnsite.cloudprovider.net.   ; mag niet
```

## Oplossingen

| Oplossing | Hoe het werkt |
| --- | --- |
| A/AAAA-record met vast adres | Kan alleen als de cloudpartij vaste IP-adressen geeft |
| ALIAS / ANAME / CNAME flattening | De DNS-provider zoekt de doelnaam op en geeft zelf A/AAAA-antwoorden terug |
| Doorverwijzing | `example.com` wijst naar een eenvoudige webserver die doorstuurt naar `www.example.com` |

ALIAS en ANAME zijn geen officiële recordtypen; elke provider heeft een eigen naam en werking.

## Veelvoorkomende fout

Een CNAME op een naam zetten die ook MX- of TXT-records heeft (bijvoorbeeld voor e-mail of verificatie). De CNAME breekt dan die andere records.

## Controle achteraf

```bash
dig example.com A +short
dig www.example.com CNAME +short
```

- Beide namen moeten naar de website leiden en de MX-records van het hoofddomein moeten intact zijn.
---
id: dns-wildcard-records-valkuilen
title: Wildcard-records in DNS: werking en valkuilen
category: netwerken
subcategory: DNS
description: Legt uit wanneer een wildcard-record zoals *.example.com wel en niet antwoordt, het verschil met een wildcard-certificaat en de risico's voor typfouten en e-mail.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, TLS]
tags: [wildcard, dns-wildcard, asterisk, subdomein, wildcard-certificaat, nxdomain, typfout, rfc4592, dns]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC 4592 | https://datatracker.ietf.org/doc/html/rfc4592 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een wildcard alleen gebruiken waar het zinvol is, en onverwacht gedrag verklaren.

## Werking

```text
*.example.com.    A    203.0.113.10
www.example.com.  A    203.0.113.20
```

- `test.example.com` geeft 203.0.113.10 (de wildcard).
- `www.example.com` geeft 203.0.113.20: een naam die zelf bestaat, gaat altijd voor.
- `a.b.example.com` geeft ook 203.0.113.10, zolang `b.example.com` niet bestaat. Een DNS-wildcard kan dus meerdere labels dekken.

## Verschil met een wildcard-certificaat

Een TLS-certificaat voor `*.example.com` geldt maar voor **één** label: wel `shop.example.com`, niet `a.b.example.com` en niet `example.com` zelf. DNS en certificaten gedragen zich hier dus anders.

## Valkuilen

- Typfouten (`wwww.example.com`) leiden naar een werkende server in plaats van een foutmelding. Dat verbergt fouten.
- Een wildcard voor MX-records kan e-mail voor niet-bestaande subdomeinen laten aankomen.
- Bij gedeelde hosting kan een vergeten wildcard ertoe leiden dat iemand anders inhoud op een subdomein van jou plaatst.

## Wanneer wel

- Platforms waarbij elke klant een eigen subdomein krijgt.
- Testomgevingen met veel tijdelijke namen.

## Controle achteraf

- `dig bestaatniet.example.com +short` toont of er een wildcard actief is.
---
id: dns-srv-records-testen-ad-sip
title: SRV-records opvragen en controleren (Active Directory, SIP en andere diensten)
category: netwerken
subcategory: DNS
description: Legt de opbouw van een SRV-record uit (prioriteit, gewicht, poort en doel) en laat zien hoe je SRV-records voor Active Directory en SIP opvraagt met nslookup, Resolve-DnsName en dig.
kind: command
platform: Windows, Linux
difficulty: gemiddeld
tech: [Netwerken, DNS, Active Directory, SIP]
tags: [srv-record, ldap, kerberos, active-directory, sip, msdcs, nslookup, resolve-dnsname, dig]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 2782 | https://datatracker.ietf.org/doc/html/rfc2782 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Controleren of clients via DNS de juiste servers voor een dienst kunnen vinden. Een pc vindt bijvoorbeeld een domeincontroller via SRV-records.

## Opbouw

```text
_ldap._tcp.example.local.  600  IN  SRV  0 100 389 dc01.example.local.
```

| Deel | Betekenis |
| --- | --- |
| `_ldap._tcp` | Dienst en protocol |
| `0` | Prioriteit: laagste wordt eerst geprobeerd |
| `100` | Gewicht: verdeling tussen records met dezelfde prioriteit |
| `389` | Poort |
| `dc01.example.local.` | De server (moet een A- of AAAA-record hebben, geen CNAME) |

## Opvragen

```powershell
Resolve-DnsName -Type SRV _ldap._tcp.dc._msdcs.example.local
nslookup -type=SRV _kerberos._tcp.example.local
```

```bash
dig SRV _sip._tls.example.com +short
```

## Veelgebruikte namen

| Dienst | SRV-naam |
| --- | --- |
| Domeincontrollers (AD) | `_ldap._tcp.dc._msdcs.<domein>` |
| Kerberos | `_kerberos._tcp.<domein>` |
| SIP over TLS | `_sip._tls.<domein>` |
| XMPP-client | `_xmpp-client._tcp.<domein>` |

## Veelvoorkomende fouten

- Een pc kan het domein niet vinden omdat hij een externe DNS-server gebruikt waar de `_msdcs`-records niet staan.
- Na het uitzetten van een oude domeincontroller staan zijn SRV-records er nog. Clients proberen dan eerst een server die niet meer bestaat.

## Controle achteraf

- Alle actieve domeincontrollers staan in de SRV-records en elke doelnaam lost op naar het juiste adres.
---
id: dns-conditional-forwarding
title: Conditional forwarding: DNS-vragen voor één domein naar een andere server sturen
category: netwerken
subcategory: DNS-beheer
description: Legt uit wanneer je conditional forwarding gebruikt (partnerdomeinen, VPN-koppelingen, cloudnetwerken) en hoe je het instelt op Windows DNS, BIND en Unbound.
kind: procedure
platform: Windows Server, Linux
difficulty: gemiddeld
tech: [Netwerken, DNS, Windows Server, BIND, Unbound]
tags: [conditional-forwarding, forwarder, windows-dns, bind, unbound, forward-zone, partnerdomein, vpn, hybride]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Interne namen van een ander netwerk (een partnerbedrijf, een tweede vestiging via VPN of een cloudnetwerk) laten oplossen zonder die zones zelf te beheren.

## Werking

De DNS-server stuurt vragen voor een bepaald domein, bijvoorbeeld `partner.local`, door naar een opgegeven server. Alle andere vragen gaan de normale weg.

## Windows Server DNS

```powershell
Add-DnsServerConditionalForwarderZone -Name "partner.local" `
  -MasterServers 10.50.0.53 -ReplicationScope "Forest"
Get-DnsServerZone -Name "partner.local"
```

## BIND

```text
zone "partner.local" {
    type forward;
    forward only;
    forwarders { 10.50.0.53; };
};
```

## Unbound

```text
forward-zone:
    name: "partner.local"
    forward-addr: 10.50.0.53

domain-insecure: "partner.local"
```

`domain-insecure` is nodig als de resolver DNSSEC valideert en het interne domein niet ondertekend is. Anders worden de antwoorden geweigerd.

## Voorwaarden

- De DNS-server kan de doelserver bereiken (route en firewall voor UDP én TCP 53).
- De doelserver staat vragen van jouw DNS-server toe.

## Controle achteraf

```powershell
Resolve-DnsName srv01.partner.local -Server <eigen-dns-server>
```

- Het antwoord moet het interne adres van de partner zijn.
---
id: dns-rebinding-aanval-bescherming
title: DNS rebinding: hoe een website je interne apparaten bereikt en hoe je dat tegenhoudt
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe een DNS-rebinding-aanval via de browser interne beheerpagina's bereikt en welke maatregelen in de resolver, op apparaten en in applicaties dat voorkomen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, DNS, Beveiliging, HTTP]
tags: [dns-rebinding, same-origin, browser, privé-adressen, unbound-private-address, dnsmasq, host-header, iot, router-beheer]
wp: [B1-K2-W1, P2-K2-W1, B1-K3-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom apparaten met een webinterface zonder wachtwoord (routers, printers, IoT) ook vanaf internet aangevallen kunnen worden, en hoe je het netwerk beschermt.

## De aanval in stappen

1. Een gebruiker bezoekt een kwaadwillende website op `aanvaller.example`.
2. Het DNS-antwoord heeft een heel korte TTL en verwijst naar de server van de aanvaller.
3. Daarna geeft dezelfde naam een **intern** adres terug, bijvoorbeeld 192.168.1.1.
4. De browser vindt dat het nog steeds dezelfde site is, dus scripts mogen nu verzoeken doen naar het interne apparaat.

## Maatregelen

**In de resolver:** weiger antwoorden met privé-adressen voor externe domeinen.

```text
# Unbound
private-address: 10.0.0.0/8
private-address: 172.16.0.0/12
private-address: 192.168.0.0/16
private-domain: "example.local"
```

```text
# dnsmasq
stop-dns-rebind
rebind-domain-ok=/example.local/
```

**Op apparaten:** zet altijd een wachtwoord op beheerinterfaces en gebruik HTTPS.

**In eigen webapplicaties:** controleer de `Host`-header en weiger onbekende namen.

## Controle achteraf

- Vraag een extern testdomein op dat naar een privé-adres verwijst; de resolver moet geen antwoord (of een fout) geven.
- Controleer dat interne namen in `private-domain` gewoon blijven werken.
---
id: dns-sinkhole-pihole-blocklists
title: DNS-sinkhole met blocklists (zoals Pi-hole): werking, inrichting en grenzen
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe een DNS-sinkhole advertenties, tracking en bekende malwaredomeinen blokkeert, hoe je hem in het netwerk inzet via DHCP en waarom DoH en vaste DNS-servers hem kunnen omzeilen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DNS, Beveiliging, DHCP]
tags: [dns-sinkhole, pi-hole, blocklist, adblocking, malware-domeinen, doh, allowlist, dhcp-optie-6, dns-filtering]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: Pi-hole-documentatie | https://docs.pi-hole.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met één DNS-server voor het hele netwerk bekende kwaadaardige en ongewenste domeinen blokkeren.

## Werking

De sinkhole is de DNS-server voor alle clients. Staat een domein op een blocklist, dan antwoordt hij met `0.0.0.0` of NXDOMAIN. Andere vragen stuurt hij door naar een gewone resolver.

## Inzetten

1. Geef de sinkhole een vast IP-adres.
2. Deel dat adres via DHCP uit als DNS-server (optie 6). Gebruik geen tweede, ongefilterde DNS-server als reserve: clients gebruiken die dan ook.
3. Blokkeer uitgaand verkeer op poort 53 behalve vanaf de sinkhole, zodat apparaten met een vast ingestelde DNS-server hem niet omzeilen.

## Grenzen

- **DNS over HTTPS (DoH):** browsers en apps kunnen DNS versleuteld naar een eigen server sturen. Firefox respecteert het testdomein `use-application-dns.net`; als de sinkhole daarop NXDOMAIN geeft, schakelt Firefox DoH standaard uit. Andere apps niet altijd.
- **Fout-positieven:** een blocklist kan een domein blokkeren dat nodig is. Houd een allowlist bij en documenteer waarom een domein erop staat.
- Een sinkhole vervangt geen endpointbeveiliging of webfilter.

## Controle achteraf

```bash
dig @<sinkhole> doubleclick.net +short
dig @<sinkhole> www.example.com +short
```

- Het eerste antwoord moet `0.0.0.0` of leeg zijn, het tweede een normaal adres.
- Controleer in het querylog dat alle clients de sinkhole gebruiken.
