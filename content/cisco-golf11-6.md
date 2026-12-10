---
id: cisco-secure-client-remote-access-vpn
title: Cisco Secure Client (AnyConnect) voor remote-access VPN: concept en beheer
category: cisco
subcategory: vpn en wan
description: Legt uit hoe de Cisco Secure Client met een ASA of FTD verbindt, welke clientprofielen en modules je beheert en hoe je een actieve VPN-sessie controleert.
kind: concept
platform: Cisco ASA en Firepower Threat Defense (FTD) met Cisco Secure Client op Windows, macOS en Linux
difficulty: gemiddeld
tech: [Cisco Secure Client, ASA, FTD, SSL VPN, IKEv2]
tags: [cisco, secure client, anyconnect, remote access, vpn, ssl, dtls, ikev2, clientprofiel, group policy, tunnel-group, headend, mfa, sessie]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Secure Client documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert wat de Cisco Secure Client doet bij een remote-access VPN, hoe de client verbinding maakt met een ASA of Secure Firewall Threat Defense (FTD) en welke profielen en modules je als beheerder tegenkomt. De client heette eerder Cisco AnyConnect Secure Mobility Client; in de praktijk zie je beide namen nog veel.

## Wat de client doet

Een remote-access VPN geeft een medewerker die thuis of onderweg werkt een beveiligde verbinding met het bedrijfsnetwerk. De client bouwt een tunnel op naar de headend, het apparaat aan de rand van het netwerk dat de VPN-sessies beëindigt. Dat is een ASA of een FTD. De tunnel loopt via SSL/TLS (met DTLS voor snel dataverkeer) of via IPsec IKEv2, afhankelijk van de instellingen op de headend.

| Onderdeel | Waar je het beheert | Doel |
| :--- | :--- | :--- |
| Headend (ASA of FTD) | ASA: CLI of ASDM. FTD: Firewall Management Center (FMC) of Firepower Device Manager (FDM) | Accepteert sessies en wijst adressen en beleid toe |
| Clientprofiel (XML) | Profile Editor, daarna op de headend geplaatst | Verbindingsinstellingen, zoals de serverlijst en het protocol |
| Modules | Group policy op de headend, of vooraf meegeïnstalleerd | Extra functies, zoals DART voor diagnose, Umbrella en ISE Posture |

## Verbindingsverloop

1. De gebruiker start de client en kiest de servernaam of een groepsalias. Daarmee komt hij in een verbindingsprofiel (op de ASA een tunnel-group).
2. De gebruiker authenticeert zich, bijvoorbeeld met een wachtwoord, een certificaat of een tweede factor via Duo.
3. De headend koppelt de sessie aan een group policy en kent een intern IP-adres uit een adrespool toe.
4. De tunnel is actief en de client toont de status en het toegewezen adres.

Het beleid per gebruikersgroep stel je in via de group policy. Zorg dat laptops van dezelfde doelgroep hetzelfde clientprofiel hebben. Verschillen leiden tot verbindingsfouten die lastig te herleiden zijn.

## Controle op de ASA

Op de ASA zie je actieve sessies met onderstaand commando. Het toont per gebruiker het toegewezen adres, de verbonden tijd en het gebruikte protocol.

```cisco
show vpn-sessiondb anyconnect
```

Op een FTD werkt hetzelfde commando in de FTD-CLI. Wil je in de onderliggende LINA-CLI werken, ga dan met `system support diagnostic-cli` naar de diagnostische CLI en typ `enable`.

## Controle achteraf

- Bevestig dat de gebruiker een actieve sessie heeft in de uitvoer van `show vpn-sessiondb anyconnect`.
- Controleer dat het toegewezen adres in de adrespool van het verbindingsprofiel of de group policy valt.
- Test toegang tot één interne server en één internetdienst om te zien of split tunneling werkt zoals bedoeld.
- Let op de versie van de client. Een te oude client past niet altijd bij de versie van de headend.

---
id: cisco-ftd-fmc-fdm-concept
title: Cisco Secure Firewall Threat Defense: beheer met FMC of FDM
category: cisco
subcategory: firewall
description: Vergelijkt het centrale beheer via Firewall Management Center (FMC) met het lokale beheer via Firepower Device Manager (FDM) en legt de opbouw van de access control policy uit.
kind: concept
platform: Cisco Secure Firewall Threat Defense (FTD) met FMC of FDM
difficulty: gemiddeld
tech: [Cisco FTD, FMC, FDM, Access Control Policy]
tags: [cisco, ftd, firepower, fmc, fdm, access control policy, security zones, prefilter, first match, beheer, manager, firewall, regels]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Cisco Secure Firewall Management Center en Device Manager documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert waarom een Cisco Secure Firewall Threat Defense (FTD) met Firewall Management Center (FMC) of met Firepower Device Manager (FDM) wordt beheerd, wat het verschil is en hoe de access control policy is opgebouwd. Daarmee kies je het beheermodel dat bij de omgeving past.

## FMC of FDM kiezen

| Kenmerk | FMC | FDM |
| :--- | :--- | :--- |
| Schaal | Meerdere FTD's vanuit één console | Eén FTD per webinterface |
| Waar het draait | Aparte beheerserver (on-premises of in de cloud) | Webinterface op de FTD zelf |
| Geschikt voor | Campus, datacenter, grote of gedistribueerde omgevingen | Klein kantoor of vestiging met één apparaat |
| Beleid delen | Beleid en objecten hergebruik je voor meerdere apparaten | Configuratie geldt alleen voor dat apparaat |

Je kiest per apparaat voor FMC of FDM; beide tegelijk kan niet. Let op: overschakelen van beheermodel wist een groot deel van de configuratie van het apparaat. Kies daarom vóór de inrichting. FDM is bovendien niet op elk model beschikbaar.

## Opbouw van de access control policy

De access control policy bepaalt welk verkeer wordt toegestaan of geblokkeerd. Een regel bestaat uit voorwaarden, zoals bron- en doelzone, bron- en doelnetwerken, poorten of applicaties, en een actie zoals Allow, Block of Trust. Onderdelen en volgorde:

1. **Prefilter policy** (alleen met FMC): wordt eerst verwerkt en kan verkeer blokkeren, met Fastpath buiten verdere inspectie houden of doorgeven aan de access control policy.
2. **Access rules**: worden van boven naar beneden gelezen. De eerste regel die past, wordt uitgevoerd. Een regel met de actie Monitor logt alleen; daarna gaat de beoordeling verder.
3. **Default action**: geldt als geen enkele regel past. Kies hier bij voorkeur blokkeren en zet logging aan.

Groepeer interfaces in security zones, zoals binnen, buiten en DMZ. Zo schrijf je regels op zonenaam in plaats van op losse interfaces, en blijft het beleid overzichtelijk.

## Controle op de FTD

Via de CLI van de FTD zie je welke manager is ingesteld. Bij beheer met FMC toont de uitvoer het adres van de FMC en de registratiestatus. Bij beheer met FDM meldt het apparaat dat het lokaal wordt beheerd.

```cisco
show managers
```

Controleer daarnaast in FMC of FDM of de laatste deployment is geslaagd. Een wijziging is pas actief na een geslaagde deployment.

## Controle achteraf

- Controleer of de volgorde van de access rules klopt; een te brede regel bovenaan maakt latere regels nutteloos.
- Bekijk de default action en de logging daarvan.
- Test één toegestane en één geblokkeerde verbinding en controleer de events in het beheerscherm.
- Noteer welk beheermodel per apparaat geldt, zodat niemand per ongeluk via de verkeerde interface wijzigt.

---
id: cisco-ise-concept-policy-sets
title: Cisco ISE: rol in netwerktoegang, policy sets en profiling
category: cisco
subcategory: beveiliging
description: Beschrijft wat Cisco Identity Services Engine doet en hoe authenticatie- en autorisatiebeleid in policy sets is opgebouwd.
kind: concept
platform: Cisco Identity Services Engine (ISE) met Cisco IOS en IOS XE switches en routers
difficulty: gevorderd
tech: [Cisco ISE, RADIUS, 802.1X, AAA]
tags: [cisco, ise, identity services engine, radius, 802.1x, policy sets, authenticatie, autorisatie, profiling, endpoint, mab, aaa]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco Identity Services Engine documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert wat Cisco Identity Services Engine (ISE) doet binnen netwerktoegang, hoe policy sets zijn opgebouwd en hoe profiling apparaten herkent. Daarna zie je hoe een switch met RADIUS aan ISE is gekoppeld.

## Wat ISE doet

ISE is het centrale punt voor wie of wat op het netwerk mag. Een switch of wifi-controller stuurt bij een aanmelding een RADIUS-verzoek naar ISE. ISE controleert de identiteit, bepaalt het beleid en stuurt een antwoord terug met autorisatiekenmerken, zoals een VLAN, een toegangslijst of een security group tag.

ISE ondersteunt onder andere:
- **802.1X** voor gebruikers en computers met een certificaat of wachtwoord;
- **MAB** (MAC Authentication Bypass) voor apparaten zonder supplicant, zoals printers;
- **Profiling** om endpoints te herkennen op basis van DHCP-, HTTP- en andere gegevens;
- **Posture** om te controleren of een apparaat aan de beveiligingseisen voldoet.

## Policy sets, authenticatie en autorisatie

Een policy set is een groep regels die voor een bepaald type verbinding geldt, bijvoorbeeld bedrade 802.1X-toegang. Binnen een policy set staan twee lagen:

1. **Authentication policy**: bepaalt tegen welke identiteitsbron wordt gecontroleerd, zoals Active Directory of de interne gebruikersdatabase.
2. **Authorization policy**: koppelt voorwaarden, zoals groepslidmaatschap of profiel, aan een autorisatieprofiel met de gewenste toegang.

Policy sets en regels worden van boven naar beneden verwerkt. De eerste overeenkomst wint. Zet specifieke regels daarom boven algemene regels, net als bij een firewall.

## Voorbeeld: switch koppelen aan ISE

De switch heeft een RADIUS-server, AAA-regels en 802.1X op de toegangspoorten nodig. De onderstaande opbouw is een schets. Vervang `<sleutel>` door het gedeelde geheim dat ook in ISE staat.

Let op: `aaa new-model` verandert direct hoe aanmelden op het apparaat werkt. Zorg vooraf voor een lokale beheerder en consoletoegang.

```cisco change
configure terminal
aaa new-model
aaa authentication login default local
radius server ISE-01
 address ipv4 10.0.0.10 auth-port 1812 acct-port 1813
 key <sleutel>
exit
aaa group server radius ISE-GROEP
 server name ISE-01
exit
aaa authentication dot1x default group ISE-GROEP
aaa authorization network default group ISE-GROEP
aaa accounting dot1x default start-stop group ISE-GROEP
aaa server radius dynamic-author
 client 10.0.0.10 server-key <sleutel>
exit
dot1x system-auth-control
interface <testpoort>
 switchport mode access
 authentication port-control auto
 mab
 dot1x pae authenticator
end
```

Het blok `dynamic-author` staat Change of Authorization toe, waarmee ISE een bestaande sessie opnieuw kan beoordelen. Begin met één testpoort.

## Controle achteraf

Controleer op de switch of een aangemelde poort een sessie heeft:

```cisco
show authentication sessions
```

Controleer daarnaast in ISE de RADIUS-live logs. Daar zie je per aanmelding welke policy set en welke autorisatieregel is gekozen. Als een gebruiker in de verkeerde regel valt, begin je met de volgorde van de policy set.

---
id: cisco-trustsec-sgt-concept
title: Cisco TrustSec en Security Group Tags: segmentatie op basis van rol
category: cisco
subcategory: beveiliging
description: Legt uit hoe TrustSec verkeer labelt met een Security Group Tag op basis van identiteit en hoe SGACL's daarop filteren.
kind: concept
platform: Cisco IOS XE switches en routers met Cisco ISE als policybron
difficulty: gevorderd
tech: [Cisco TrustSec, SGT, SGACL, Cisco ISE]
tags: [cisco, trustsec, security group tag, sgt, sgacl, segmentatie, rolgebaseerd, egress, ise, identiteit, micro-segmentatie, beleid]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Cisco TrustSec documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe Cisco TrustSec met Security Group Tags (SGT's) verkeer koppelt aan een rol in plaats van aan een IP-adres. Ook zie je hoe Security Group ACL's (SGACL's) op basis van die rollen filteren en hoe je de toestand controleert op de switch.

## Van IP-adres naar rol

Bij klassieke ACL's bepaal je toegang op basis van IP-adressen en subnetten. Dat wordt snel onoverzichtelijk als gebruikers of apparaten vaak van locatie of adres wisselen. TrustSec werkt anders. Bij de aanmelding kent ISE een SGT toe aan de gebruiker of het apparaat, bijvoorbeeld `Medewerkers` of `Printers`. Die tag reist mee in de Ethernet-header (inline tagging) of de koppeling tussen IP-adres en SGT wordt met SXP aan andere apparaten doorgegeven.

| Begrip | Betekenis |
| :--- | :--- |
| SGT | Een getal dat de rol van de bron of het doel aangeeft |
| Classificatie | Het toekennen van een SGT, meestal via ISE bij authenticatie |
| SGACL | Een toegangslijst die bepaalt welke rol naar welke rol mag |
| Handhaving (enforcement) | De switch die de SGACL toepast, meestal op de uitgaande poort |

## SGACL's en handhaving

Een SGACL beschrijft toegang tussen twee SGT's, bijvoorbeeld: `Medewerkers` mogen met HTTPS naar `Servers`. ISE beheert de SGACL's in de TrustSec-matrix en de switches halen ze daar op. De switch het dichtst bij de bestemming past de regel toe. Daarom spreek je van egress-handhaving: de controle vindt plaats waar het verkeer het netwerk verlaat.

Handhaving moet op de switch aanstaan, met `cts role-based enforcement` en voor geschakeld verkeer ook `cts role-based enforcement vlan-list <vlans>`. Een SGACL zonder passende SGT-toewijzing heeft geen effect. Controleer daarom eerst of de rollen op de switch zichtbaar zijn voordat je het beleid verder uitwerkt.

## Controle op de switch

Met de onderstaande commando's controleer je de omgevingsgegevens van TrustSec, de statische en dynamische SGT-toewijzingen en de geldende permissies.

```cisco
show cts environment-data
show cts role-based sgt-map all
show cts role-based permissions
show cts role-based counters
```

Met `show cts environment-data` zie je of de switch de TrustSec-omgeving met ISE heeft gesynchroniseerd. Ontbreekt die synchronisatie, dan zijn SGT's en SGACL's niet betrouwbaar.

## Controle achteraf

- Controleer dat ISE de juiste SGT heeft toegekend aan een testgebruiker.
- Controleer dat de switch dezelfde SGT's toont als ISE.
- Test één toegestane en één geblokkeerde verbinding tussen twee rollen.
- Houd de lijst van SGT's kort en duidelijk benoemd, zodat beheerders de rol uit de naam kunnen afleiden.

---
id: cisco-umbrella-dns-beveiliging
title: Cisco Umbrella: DNS-beveiliging en webfiltering vanuit de cloud
category: cisco
subcategory: beveiliging
description: Beschrijft hoe Cisco Umbrella kwaadaardige domeinen blokkeert op DNS-niveau en hoe je netwerken en roaming clients aan het beleid koppelt.
kind: concept
platform: Cisco Umbrella DNS-beveiliging met netwerkgebaseerde en roaming clientinstellingen
difficulty: gemiddeld
tech: [Cisco Umbrella, DNS, webfiltering]
tags: [cisco, umbrella, dns, dns-filtering, webfiltering, roaming client, netwerkidentiteit, categorieën, blokkeerpagina, malware, phishing, beleid]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco Umbrella documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe Cisco Umbrella verbindingen naar kwaadaardige of ongewenste websites blokkeert door al bij de DNS-aanvraag in te grijpen. Ook zie je hoe je een kantoornetwerk en roaming clients aan het juiste beleid koppelt en hoe je de werking controleert.

## Werking van DNS-filtering

Voordat een browser verbinding maakt met een website, vraagt hij het IP-adres van de domeinnaam op via DNS. Umbrella beantwoordt die vraag als resolver. Staat het domein op een blocklist of valt het in een ongewenste categorie, dan krijgt de gebruiker een blokkeerpagina of geen antwoord. Zo wordt de verbinding gestopt voordat er contact met de website is.

Umbrella werkt met identiteiten:
- **Netwerk**: het publieke IP-adres van een kantoor. Alle apparaten achter dat adres krijgen het beleid van dat netwerk.
- **Roaming computer**: een laptop met de Umbrella-module van Cisco Secure Client, die ook buiten het kantoor de DNS-aanvragen naar Umbrella stuurt.
- **Beleid**: regels per identiteit, met categorieën, uitzonderingen en blocklists.

## Kantoornetwerk koppelen

Om een kantoor op Umbrella aan te sluiten stel je de Umbrella-resolvers 208.67.222.222 en 208.67.220.220 in als forwarders op de interne DNS-server, of op de router als die DNS afhandelt. In een Active Directory-domein blijven werkstations de interne DNS-server gebruiken; anders werkt het aanmelden bij het domein niet goed. Registreer daarna het publieke IP-adres van het kantoor als netwerkidentiteit in het Umbrella-dashboard en koppel daar het beleid aan.

Test vanaf een werkstation met zijn gewone DNS-instelling:

```text
nslookup -type=txt debug.opendns.com
nslookup internetbadguys.com
```

De eerste aanvraag geeft alleen diagnostische gegevens terug als het verkeer via Umbrella loopt. `internetbadguys.com` is een testdomein voor phishing: staat die categorie in het beleid op blokkeren, dan krijg je het adres van de blokkeerpagina.

## Controle achteraf

- Controleer dat het publieke IP-adres van het kantoor in het dashboard overeenkomt met het adres waarvandaan de aanvragen komen. Bij een dynamisch adres moet je wijzigingen bijwerken.
- Open `http://internetbadguys.com` en controleer dat de blokkeerpagina verschijnt.
- Bekijk in het dashboard de logs van de afgelopen uren om te zien of verkeer aan de juiste identiteit wordt toegeschreven.
- Let op: een resolver die alleen op één werkstation is ingesteld, beschermt het netwerk niet. Controleer de DNS-server, de DHCP-instellingen en of werkstations geen andere resolver gebruiken.

---
id: cisco-duo-mfa-beheertoegang
title: Cisco Duo: multifactorauthenticatie voor VPN en beheertoegang
category: cisco
subcategory: beveiliging
description: Legt uit hoe Duo MFA toevoegt aan VPN- en RADIUS-logins en welke onderdelen, zoals de Duo Authentication Proxy, daarvoor nodig zijn.
kind: procedure
platform: Cisco Duo met Duo Authentication Proxy op Windows of Linux en Cisco ASA of FTD als RADIUS-client
difficulty: gemiddeld
tech: [Cisco Duo, RADIUS, MFA, Duo Authentication Proxy]
tags: [cisco, duo, mfa, multifactor, tweede factor, radius, authentication proxy, vpn, beheertoegang, failmode, integratiesleutel, admin portaal]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Cisco Duo documentatie | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe Cisco Duo een tweede factor toevoegt aan VPN- en RADIUS-aanmeldingen en welke onderdelen daarvoor nodig zijn. Je ziet ook hoe de Duo Authentication Proxy tussen je apparaat en de Duo-cloud staat, en hoe je de koppeling controleert.

## Onderdelen

| Onderdeel | Rol |
| :--- | :--- |
| Duo-cloud | Controleert de tweede factor, zoals een push of een code |
| Duo Authentication Proxy | Service op een eigen server die RADIUS-verzoeken doorstuurt naar Duo |
| RADIUS-client | Het apparaat dat de aanmelding start, zoals een ASA of FTD |
| Eerste factor | Het wachtwoord of certificaat, meestal gecontroleerd via Active Directory |

De proxy ontvangt het RADIUS-verzoek van de headend, laat het wachtwoord controleren door Active Directory en vraagt daarna de tweede factor bij Duo op.

## Stappen

1. Voeg in het Duo Admin Panel een applicatie van het type RADIUS toe en noteer de integratiesleutel, de geheime sleutel en de API-hostnaam.
2. Installeer de Duo Authentication Proxy op een server die bereikbaar is voor de headend, Active Directory en de Duo-cloud.
3. Vul het configuratiebestand `authproxy.cfg` in met de waarden uit stap 1, een serviceaccount voor Active Directory en een nieuw gedeeld geheim voor de RADIUS-koppeling.
4. Herstart de proxyservice. Op Windows met `net stop DuoAuthProxy` en `net start DuoAuthProxy`, op Linux met `sudo /opt/duoauthproxy/bin/authproxyctl restart`.
5. Stel op de ASA of FTD de proxy in als RADIUS-server voor het VPN-verbindingsprofiel. Verhoog de RADIUS-time-out naar ongeveer 60 seconden, zodat de gebruiker tijd heeft om de push goed te keuren.
6. Test eerst met een apart testprofiel en een testgebruiker.

Een voorbeeld van `authproxy.cfg`. Alle waarden tussen `<>` vul je zelf in:

```text
[ad_client]
host=<domeincontroller>
service_account_username=<serviceaccount>
service_account_password=<wachtwoord>
search_dn=<basis-dn>

[radius_server_auto]
ikey=<integratiesleutel>
skey=<geheime-sleutel>
api_host=<api-hostnaam-uit-duo>
radius_ip_1=<ip-van-de-radius-client>
radius_secret_1=<wachtwoord>
port=1812
failmode=secure
client=ad_client
```

Met `failmode` bepaal je wat er gebeurt als Duo niet bereikbaar is. Bij `secure` wordt de aanmelding geweigerd, bij `safe` volstaat de eerste factor. Kies bewust en documenteer je keuze.

## Controle achteraf

- Controleer `authproxy.log` in de map `log` van de installatie op foutmeldingen.
- Meld je aan met een testaccount en controleer of de push verschijnt.
- Controleer in het Duo Admin Panel het aanmeldingslogboek voor geslaagde en mislukte pogingen.
- Beperk de toegang tot het configuratiebestand, want daarin staan geheimen.

---
id: cisco-talos-dreigingsinformatie
title: Cisco Talos: dreigingsinformatie en IP- en domeinreputatie opzoeken
category: cisco
subcategory: beveiliging
description: Beschrijft wat Cisco Talos is en hoe je de reputatiedatabase gebruikt bij het onderzoeken van verdacht verkeer.
kind: reference
platform: Cisco Talos Intelligence reputatiedatabase, bruikbaar voor IP-adressen, domeinen en bestanden
difficulty: beginner
tech: [Cisco Talos, reputatie, threat intelligence]
tags: [cisco, talos, threat intelligence, reputatie, ip-reputatie, domeinreputatie, categorie, dreiging, onderzoek, verdacht verkeer, indicator, ioc]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Cisco Talos Intelligence | https://talosintelligence.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert wat Cisco Talos is, welke informatie de reputatiedatabase bevat en hoe je die gebruikt bij het onderzoeken van verdacht verkeer. Talos is een hulpmiddel bij je analyse. Het vervangt geen eigen onderzoek.

## Wat Talos is

Talos is de dreigingsinformatieorganisatie van Cisco. Het team volgt aanvallen, malware en phishingcampagnes en verzamelt daarover gegevens. Die gegevens komen terecht in de reputatiedatabase, die ook door andere Cisco-producten wordt gebruikt, zoals firewalls, webfilters en DNS-beveiliging.

De database bevat onder andere:
- **IP-reputatie**: een inschatting van de betrouwbaarheid van een IP-adres, bijvoorbeeld op basis van eerder spamgedrag of botnetactiviteit.
- **Domeinreputatie**: de reputatie van een domeinnaam, inclusief de categorie waarin het domein valt.
- **Bestandsreputatie**: informatie over bekende kwaadaardige bestanden op basis van hun hashwaarde.

## Een indicator opzoeken

1. Noteer de indicator die je wilt onderzoeken, zoals een IP-adres, domein of SHA-256-hash van een bestand. Haal die uit de logs van de firewall, proxy of DNS.
2. Zoek de waarde op via het Talos Reputation Center of, voor een hash, via de bestandsreputatie van Talos. Noteer de reputatie en eventuele categorie.
3. Vergelijk de uitkomst met een tweede bron, zoals een andere threat-intelligence-dienst of een interne blocklist.
4. Leg het resultaat vast in je incidentdossier, samen met datum, tijd en de bron van de indicator.

Een negatieve reputatie is een sterke aanwijzing, maar geen bewijs op zichzelf. Een legitieme dienst die op een gedeeld IP-adres draait, kan ook een slechte reputatie krijgen. Andersom bewijst een neutrale of onbekende reputatie niet dat iets veilig is.

## Controle achteraf

- Controleer of de reputatie past bij het gedrag in de logs, zoals het aantal verbindingen en de tijdstippen.
- Kijk of de indicator ook in andere logs voorkomt, zoals DNS-logs en proxylogs van dezelfde periode.
- Blokkeer een indicator pas na afweging van het effect op andere systemen, vooral bij gedeelde IP-adressen.
- Documenteer de conclusie zodat een collega het onderzoek kan nalopen.

---
id: cisco-acl-object-groups
title: Object groups in Cisco ACL's: netwerk- en servicegroepen voor overzichtelijke regels
category: cisco
subcategory: beveiliging
description: Toont hoe object groups op Cisco IOS lange ACL's inkorten en beter onderhoudbaar maken door netwerken, hosts en poorten te bundelen.
kind: command
platform: Cisco IOS en IOS XE routers en Layer 3-switches
difficulty: gemiddeld
tech: [Cisco IOS, ACL, object-group, TCP/IP]
tags: [cisco, ios, acl, object-group, network object-group, service object-group, poorten, subnetten, onderhoud, overzicht, extended acl, filtering]
wp: [B1-K2-W1, B1-K2-W2]
status: practice
source: Cisco IOS Security Configuration Guide, Object Groups for ACLs | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe object groups een lange ACL inkorten. In plaats van dezelfde subnetten en servers in elke regel te herhalen, bundel je ze in een groep. Een wijziging doe je dan op één plek. Dat maakt de ACL overzichtelijker en minder foutgevoelig.

## Soorten object groups

| Type | Commando | Inhoud |
| :--- | :--- | :--- |
| Netwerk | `object-group network <naam>` | Subnetten en losse hosts |
| Service | `object-group service <naam>` | Protocollen en poorten, bijvoorbeeld TCP 80 en 443 |

Dit is de syntax van IOS en IOS XE. De ASA gebruikt andere trefwoorden, zoals `network-object`. Niet elk switchplatform ondersteunt object groups; controleer dat voor jouw model en softwareversie.

## Voorbeeld: groepen in een ACL

Het onderstaande voorbeeld laat het kantoornetwerk met HTTP en HTTPS bij twee servers in de DMZ. De ACL staat uitgaand op de DMZ-interface. Al het andere verkeer richting de DMZ, ook van internet of van beheerders, wordt daar geblokkeerd en gelogd. Voeg dus eerst regels toe voor alles wat bereikbaar moet blijven.

```cisco change
configure terminal
object-group network KANTOOR-NETWERKEN
 10.10.10.0 255.255.255.0
 10.10.20.0 255.255.255.0
exit
object-group network SERVERS-DMZ
 host 192.168.50.10
 host 192.168.50.11
exit
object-group service WEB-DIENSTEN
 tcp eq www
 tcp eq 443
exit
ip access-list extended DMZ-TOEGANG
 permit object-group WEB-DIENSTEN object-group KANTOOR-NETWERKEN object-group SERVERS-DMZ
 deny ip any any log
exit
interface <dmz-interface>
 ip access-group DMZ-TOEGANG out
end
```

In de `permit`-regel staat eerst de servicegroep, dan de bron en dan het doel. Komt er een server bij, dan voeg je alleen een `host`-regel toe aan `SERVERS-DMZ`.

## Controle achteraf

```cisco
show object-group
show access-lists DMZ-TOEGANG
```

Met `show object-group` controleer je de inhoud van de groepen. Met `show access-lists` zie je de regels en tellers. Stijgt de teller op de `deny`-regel terwijl een server bereikbaar moet zijn, controleer dan de groepsinhoud op typefouten in het adres of het masker.

---
id: cisco-acl-time-range
title: Tijdgebaseerde ACL's op Cisco IOS met time-range
category: cisco
subcategory: beveiliging
description: Laat zien hoe je ACL-regels alleen op bepaalde tijden laat gelden met time-range en waarom een juiste klok via NTP daarvoor essentieel is.
kind: procedure
platform: Cisco IOS en IOS XE routers en Layer 3-switches
difficulty: gemiddeld
tech: [Cisco IOS, ACL, time-range, NTP]
tags: [cisco, ios, acl, time-range, tijdgebaseerd, werktijd, periodic, absolute, ntp, klok, show clock, extended acl, filtering]
wp: [B1-K2-W1, B1-K2-W2]
status: practice
source: Cisco IOS Security Configuration Guide, Time-Based ACLs | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe je een ACL-regel alleen op bepaalde tijden laat gelden. Denk aan webverkeer dat alleen tijdens werktijd is toegestaan. Een `time-range` bepaalt wanneer een regel actief is. Zonder een juiste klok op het apparaat werkt dit niet betrouwbaar.

## Stap 1: de klok controleren

Een `time-range` gebruikt de systeemklok van het apparaat. Staat de klok fout, dan zijn de regels op het verkeerde moment actief of inactief. Controleer de klok voordat je begint:

```cisco
show clock
```

Laat de klok synchroniseren via NTP en stel de tijdzone en zomertijd in, zodat de werktijden kloppen met de lokale tijd. Voor Nederland:

```cisco change
configure terminal
ntp server <ip-van-ntp-server>
clock timezone CET 1 0
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
end
```

## Stap 2: de time-range aanmaken

Een time-range heeft een naam en een of meer tijdsregels. Met `periodic weekdays` geldt de regel op werkdagen tussen twee tijden.

```cisco change
configure terminal
time-range WERKTIJD
 periodic weekdays 08:00 to 17:00
exit
end
```

## Stap 3: de time-range aan de ACL koppelen

Voeg de naam van de time-range toe aan de regels die alleen tijdens werktijd moeten gelden en pas de ACL toe op de interface van het kantoornetwerk. Daarbuiten valt het webverkeer onder de deny-regels. Ander verkeer, zoals DNS, blijft toegestaan.

```cisco change
configure terminal
ip access-list extended KANTOOR-IN
 permit tcp 10.10.10.0 0.0.0.255 any eq www time-range WERKTIJD
 permit tcp 10.10.10.0 0.0.0.255 any eq 443 time-range WERKTIJD
 deny tcp 10.10.10.0 0.0.0.255 any eq www
 deny tcp 10.10.10.0 0.0.0.255 any eq 443
 deny udp 10.10.10.0 0.0.0.255 any eq 443
 permit ip any any
exit
interface <kantoor-interface>
 ip access-group KANTOOR-IN in
end
```

De regel met UDP 443 blokkeert QUIC altijd; anders zou webverkeer via de laatste regel om de tijdsbeperking heen gaan. Browsers vallen dan terug op TCP. Had de interface al een ACL, dan vervang je die met `ip access-group`.

## Controle achteraf

```cisco
show time-range
show ip access-lists KANTOOR-IN
```

Met `show time-range` zie je of `WERKTIJD` actief is. In de ACL-uitvoer staat achter de tijdgebonden regels `(active)` of `(inactive)`. Test binnen en buiten werktijd en controleer dat `show clock` de juiste tijd toont.

---
id: cisco-ssh-public-key-authenticatie
title: SSH met public-key-authenticatie op Cisco IOS
category: cisco
subcategory: beveiliging
description: Beschrijft hoe je beheerders op Cisco IOS met een SSH-sleutel laat inloggen in plaats van alleen met een wachtwoord.
kind: procedure
platform: Cisco IOS en IOS XE routers en switches met SSHv2
difficulty: gevorderd
tech: [Cisco IOS, SSHv2, RSA, public key]
tags: [cisco, ios, ssh, public key, publieke sleutel, rsa, pubkey-chain, key-string, vty, beheertoegang, ssh-keygen, wachtwoord, login local]
wp: [B1-K2-W1, B1-K2-W2]
status: practice
source: Cisco IOS Security Configuration Guide, Secure Shell | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert hoe een beheerder op een Cisco IOS-apparaat inlogt met een SSH-sleutelpaar in plaats van alleen met een wachtwoord. Een sleutel is veel moeilijker te raden dan een wachtwoord, en je typt bij het aanmelden geen apparaatwachtwoord meer.

## Stap 1: sleutelpaar maken op de werkplek

Maak op de beheerwerkplek een RSA-sleutelpaar en beveilig de privésleutel met een wachtwoordzin. Alleen de publieke sleutel gaat naar het apparaat. Een regel in de IOS-CLI is beperkt in lengte, dus knip het base64-deel in stukken.

```bash
ssh-keygen -t rsa -b 4096 -f ~/.ssh/cisco_admin
awk '{print $2}' ~/.ssh/cisco_admin.pub | fold -w 72
```

Op Windows doet dit hetzelfde in PowerShell:

```powershell
((Get-Content $env:USERPROFILE\.ssh\cisco_admin.pub) -split ' ')[1] -split '(.{72})' -ne ''
```

## Stap 2: SSHv2 en de gebruiker instellen

Plak de uitvoer van stap 1 op de plaats van `<base64-regels>`, zonder `ssh-rsa` en zonder commentaar. Heeft het apparaat al RSA-sleutels, sla dan de regel `crypto key generate` over.

```cisco change
configure terminal
ip domain name <domeinnaam>
crypto key generate rsa modulus 2048
ip ssh version 2
username ADMIN privilege 15 secret <wachtwoord>
ip ssh pubkey-chain
 username ADMIN
  key-string
   <base64-regels>
  exit
 exit
exit
line vty 0 15
 login local
 transport input ssh
end
```

Het wachtwoord van de gebruiker blijft geldig, ook via SSH. Kies daarom een sterk wachtwoord en bewaar het als noodtoegang.

## Stap 3: inloggen testen

Houd je huidige sessie open en test in een tweede venster met de privésleutel:

```bash
ssh -v -i ~/.ssh/cisco_admin ADMIN@<ip-van-het-apparaat>
```

Oudere IOS-versies kennen alleen `ssh-rsa`-handtekeningen. Weigert een recente OpenSSH-client de sleutel, voeg dan `-o PubkeyAcceptedAlgorithms=+ssh-rsa` toe.

## Sleutel intrekken

Vertrekt een beheerder, verwijder dan zijn publieke sleutel en ook zijn lokale account, anders kan hij nog met het wachtwoord inloggen.

```cisco change
configure terminal
ip ssh pubkey-chain
 no username <gebruiker>
exit
no username <gebruiker>
end
```

## Controle achteraf

```cisco
show ip ssh
show ssh
show users
```

Met `show ip ssh` controleer je de SSH-versie en de status van de server, met `show ssh` en `show users` de actieve sessies. In de uitvoer van `ssh -v` zie je of de sleutel is aangeboden en geaccepteerd.
