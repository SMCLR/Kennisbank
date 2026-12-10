---
id: cisco-nso-netwerkorkestratie
title: Cisco NSO: netwerkdiensten orkestreren over apparaten van meerdere leveranciers
category: cisco
subcategory: automatisering
description: Begrijp hoe Cisco NSO een dienst vastlegt in een datamodel, de apparaten via NED's bereikt en wijzigingen als één transactie doorvoert.
kind: concept
platform: Cisco NSO (Network Services Orchestrator)
difficulty: gevorderd
tech: [Cisco NSO, YANG, NETCONF, NED]
tags: [orchestratie, ned, services, transacties, yang]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Cisco Network Services Orchestrator | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco NSO (Network Services Orchestrator) richt een netwerkdienst, zoals een klantcircuit of een VPN, in één keer in op meerdere apparaten. Je beschrijft de dienst in een datamodel, en NSO vertaalt die beschrijving naar de configuratie per apparaat. Dit artikel legt uit welke bouwstenen daarbij horen en hoe je een wijziging controleert voordat je hem vastlegt.

## Bouwstenen

| Onderdeel | Functie |
| --- | --- |
| Datamodel (YANG) | Beschrijft de apparaten, de configuratie en de diensten op een gestructureerde manier. |
| NED (Network Element Driver) | Koppelt het model aan een apparaattype, bijvoorbeeld via CLI, NETCONF, SNMP of een REST-API. |
| Service | Een eigen model met logica die uit een paar dienstparameters de configuratie voor alle betrokken apparaten afleidt. |
| Transactie | Een wijziging die op alle apparaten samen wordt doorgevoerd, of op geen enkel apparaat. |

Dankzij NED's beheer je apparaten van meerdere leveranciers vanuit één systeem. De NED kent de syntaxis of interface van het apparaat; de rest van NSO werkt met het model.

Een service is de plek waar de orkestratie plaatsvindt. Je geeft bijvoorbeeld een klantnaam, een VLAN en een adres op, en de servicelogica bepaalt welke configuratie op welke routers en switches moet komen.

## Controleren voordat je vastlegt

Bekijk eerst welke apparaten NSO beheert en of de opgeslagen configuratie nog overeenkomt met het apparaat. De voorbeelden gebruiken de Cisco-stijl van de NSO-CLI (`ncs_cli -C`).

```text safe
show devices list
devices device R1 check-sync
devices device R1 compare-config
```

Is een apparaat niet in sync, bepaal dan eerst welke kant klopt. `sync-from` neemt de configuratie van het apparaat over in NSO; `sync-to` doet het omgekeerde en overschrijft wijzigingen die buiten NSO om op het apparaat zijn gemaakt.

```text change
devices device R1 sync-from
```

Bekijk daarna de wijziging in een proefrun (dry-run), die niets doorvoert.

```cisco change
config
! voer hier de servicewijziging in
commit dry-run outformat native
```

De uitvoer toont per apparaat welke commando's of berichten NSO zou versturen. Klopt die lijst, voer dan `commit` uit. Klopt hij niet, verlaat dan de configuratiemodus met `abort`.

> [!VERIFIEER]
> De namen van apparaten en services verschillen per installatie. Controleer welke datamodellen jouw NSO-versie laadt en welke NED-versie bij je apparaten hoort.

## Veelgemaakte fouten

- **Niet-gesynchroniseerde apparaten**: NSO rekent dan vanuit een verouderde basis. Voer eerst een check-sync uit.
- **NED die niet bij de softwareversie past**: de commit mislukt of de configuratie wordt niet goed vertaald.
- **Dry-run overslaan**: je ziet dan niet vooraf welke regels veranderen.
- **Service achteloos verwijderen**: NSO haalt dan de door die dienst aangemaakte configuratie op alle betrokken apparaten weg. Doe dit alleen na een dry-run en na controle van de getroffen regels.

## Controle achteraf

Voer na de commit `devices check-sync` uit. De betrokken apparaten horen in sync te zijn. Test daarnaast op de apparaten zelf of de dienst werkt. Bewaar de uitvoer van de dry-run bij de wijziging, zodat je later kunt terugzien wat er is doorgevoerd.

---
id: cisco-tweedehands-apparatuur-licentie-support
title: Tweedehands Cisco-apparatuur: softwarelicenties, supportrechten en grijze markt
category: cisco
subcategory: lifecycle en support
description: Controleer bij gebruikte Cisco-hardware het serienummer, de licentiestatus en de supportdekking voordat je hem in productie neemt.
kind: reference
platform: Cisco IOS XE-switches en -routers (gebruikte apparatuur)
difficulty: gemiddeld
tech: [Cisco Smart Licensing, Cisco Support, IOS XE, serienummer]
tags: [licentie, support, grijze markt, serienummer, namaak]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: Cisco Support | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruikte Cisco-apparatuur is vaak goedkoper dan nieuwe, maar met de hardware krijg je niet vanzelf alle rechten. Support en softwaregebruik zijn gekoppeld aan serienummers, contracten en Cisco-accounts. Dit artikel laat zien wat je controleert voordat je zo'n apparaat in gebruik neemt, en waaraan je grijze handel en namaak kunt herkennen.

## Wat je controleert

| Controlepunt | Waarom het telt | Hoe je het controleert |
| --- | --- | --- |
| Serienummer | Support en garantie zijn aan het serienummer gekoppeld. | Lees het op het apparaat uit en vergelijk het met de factuur. |
| Licenties | Softwarelicenties gaan niet automatisch mee naar een nieuwe eigenaar. | Controleer de licentiestatus en vraag om bewijs van aankoop. |
| Supportdekking | Zonder contract geen gewone TAC-hulp en meestal geen recht op nieuwe softwarereleases. | Gebruik de Check Coverage-tool van Cisco. |
| Namaak | Labels, modelaanduiding en serienummer komen soms niet overeen. | Vergelijk de uitvoer van het apparaat met het label op het chassis. |

Op het apparaat zelf haal je de belangrijkste gegevens op met deze commando's:

```text safe
show version
show inventory
show license summary
show license status
show license udi
```

`show version` toont onder meer het model en het serienummer van het chassis. `show inventory` toont de modules en hun serienummers. `show license udi` geeft de combinatie van product-ID en serienummer. Wat `show license summary` en `show license status` tonen, hangt af van de versie. Oudere IOS XE 16-versies tonen of het apparaat bij een Smart Account is geregistreerd. Vanaf IOS XE 17.3.2 geldt Smart Licensing Using Policy: registratie is dan niet meer nodig, dus een werkende licentie bewijst niet dat je er recht op hebt.

## Licenties en support overnemen

Een licentie verhuis je niet met een CLI-commando. Cisco heeft een eigen beleid voor overdracht en herlicentiëring van software op gebruikte apparatuur. Voor een nieuw supportcontract kan Cisco eerst een inspectie en nieuwe licenties eisen, met bijbehorende kosten. Laat de verkoper schriftelijk bevestigen waar het apparaat vandaan komt en wat je erbij krijgt, en vraag dit vóór aankoop na bij Cisco of een Cisco-partner.

## Veelgemaakte fouten

- **Alleen op de prijs kopen**: zonder supportdekking kan een storing duurder uitvallen dan het prijsvoordeel.
- **Aannemen dat support meegaat**: een supportcontract van de vorige eigenaar gaat niet vanzelf over.
- **Software van onbekende bronnen**: haal firmware alleen via officiële kanalen. Vergelijk de hash van het image met die op de downloadpagina van Cisco, bijvoorbeeld met `verify /sha512 flash:<bestandsnaam>`.
- **Werkend verwarren met gelicentieerd**: dat een functie werkt, zegt niets over het gebruiksrecht.

## Controle achteraf

Vergelijk na ontvangst het serienummer uit `show version` met het label en de factuur. Controleer het ook met de Check Coverage-tool. Bewaar de uitvoer en de verklaring van de verkoper bij de administratie van het apparaat.

---
id: cisco-mpls-ldp-configuratie-ios
title: MPLS en LDP op Cisco IOS configureren: mpls ip, labelbindingen en show mpls forwarding-table
category: cisco
subcategory: routing
description: Zet een klein MPLS-lab op met LDP tussen twee routers en controleer de LDP-buren, de labelbindingen en de forwarding-tabel.
kind: procedure
platform: Cisco IOS (klassieke MPLS-configuratie met LDP)
difficulty: gevorderd
tech: [MPLS, LDP, OSPF, Cisco IOS]
tags: [mpls, ldp, labelbinding, forwarding-table, lab]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Cisco IOS MPLS | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

MPLS stuurt pakketten door op basis van labels in plaats van het bestemmingsadres. LDP (Label Distribution Protocol) verdeelt die labels tussen de routers. Dit artikel zet een klein lab op met twee routers die via OSPF elkaars loopback leren en daarna met LDP labels uitwisselen. Je controleert de buurrelatie, de labelbindingen en de forwarding-tabel.

## Configuratie

Het lab bestaat uit R1 (loopback 1.1.1.1) en R2 (loopback 2.2.2.2), verbonden via 10.0.12.0/30. MPLS vereist CEF (`ip cef`), dat op de meeste routers standaard aanstaat. Configuratie van R1:

```cisco change
configure terminal
ip cef
mpls label protocol ldp
interface Loopback0
 ip address 1.1.1.1 255.255.255.255
interface GigabitEthernet0/0
 ip address 10.0.12.1 255.255.255.252
 mpls ip
 no shutdown
router ospf 1
 network 10.0.12.0 0.0.0.3 area 0
 network 1.1.1.1 0.0.0.0 area 0
exit
mpls ldp router-id Loopback0 force
end
write memory
```

Op R2 voer je hetzelfde in, met 2.2.2.2 op Loopback0, 10.0.12.2 op de interface en `network 2.2.2.2 0.0.0.0 area 0` onder OSPF.

`mpls ip` schakelt MPLS en LDP op de interface in; dit moet aan beide kanten van de verbinding. `mpls ldp router-id Loopback0 force` maakt de loopback direct het LDP-router-id. Op een werkend netwerk vallen de LDP-sessies daarbij even weg.

## Controleren

```text safe
show mpls interfaces
show mpls ldp neighbor
show mpls ldp bindings
show mpls forwarding-table
```

Bij de LDP-buur hoort `State: Oper` te staan. `show mpls ldp bindings` toont per prefix het lokale label en het label van de buur. In de forwarding-tabel van R1 staat bij 2.2.2.2/32 `Pop Label`. Dat is juist: R2 is zelf de eindbestemming en adverteert daarom implicit null, zodat R1 het pakket zonder label verstuurt. Wil je echt labels zien wisselen, voeg dan een derde router achter R2 toe.

> [!VERIFIEER]
> De uitvoer van LDP-commando's verschilt per IOS-versie. Controleer de kolomnamen op jouw router.

## Veelgemaakte fouten

- **mpls ip op de verkeerde interface**: het hoort op de verbinding met de buur, niet op de loopback.
- **Geen route naar het router-id van de buur**: de LDP-sessie komt dan niet tot stand, ook al zien de routers elkaars hello-berichten.
- **Router-id niet vastgelegd**: de router kiest er dan zelf een, mogelijk een adres dat de buur niet kan bereiken.

## Controle achteraf

Controleer met `show mpls ldp neighbor` dat de sessie operationeel is en met `show mpls forwarding-table` dat 2.2.2.2/32 vermeld staat. Test daarna vanaf R1 de bereikbaarheid.

```text safe
ping 2.2.2.2 source Loopback0
```

---
id: cisco-secure-workload-microsegmentatie
title: Cisco Secure Workload: applicatieafhankelijkheden in kaart brengen voor microsegmentatie
category: cisco
subcategory: security
description: Leer hoe Secure Workload met agents verkeersstromen tussen workloads vastlegt, en hoe je daaruit veilig beleid afleidt voordat je het afdwingt.
kind: concept
platform: Cisco Secure Workload met agents op Linux-workloads
difficulty: gevorderd
tech: [Cisco Secure Workload, microsegmentatie, agents, Linux]
tags: [microsegmentatie, afhankelijkheden, agents, beleid, zero trust]
wp: [B1-K3-W1, P2-K1-W1]
status: general
source: Cisco Secure Workload | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsegmentatie beperkt welke workloads met elkaar mogen praten. Een te strak beleid breekt een applicatie, en een te ruim beleid biedt weinig bescherming. Cisco Secure Workload helpt die balans te vinden. Agents op de workloads leggen vast welke verbindingen er bestaan, en het platform leidt daaruit de afhankelijkheden en een beleidsvoorstel af. Dit artikel beschrijft die volgorde en waar het misgaat.

## Werkwijze in fasen

| Fase | Wat er gebeurt | Resultaat |
| --- | --- | --- |
| 1. Agents installeren | Een agent op elke workload stuurt verkeersinformatie naar het platform. | Verkeer is zichtbaar. |
| 2. Verkeer observeren | Het platform legt vast wie met wie praat, op welke poort en vanuit welk proces. | Afhankelijkheden ontstaan. |
| 3. Groepen controleren | Je controleert de indeling in scopes, labels en clusters. | Groepen komen overeen met de applicatie. |
| 4. Beleid analyseren | Het voorgestelde beleid wordt met echt verkeer vergeleken zonder iets te blokkeren. | Je ziet wat geblokkeerd zou worden. |
| 5. Gefaseerd afdwingen | Je zet enforcement per applicatie aan, niet overal tegelijk. | Beperkt effect bij fouten. |

Bij enforcement past de agent op Linux de hostfirewall aan. Controleer daarom vooraf in het agentprofiel wat er met bestaande firewallregels gebeurt.

Op een Linux-workload kun je zelf controleren welke poorten openstaan en welke verbindingen actief zijn:

```text safe
sudo ss -tulpn
sudo ss -tnp
```

Het eerste commando toont de luisterende TCP- en UDP-poorten, het tweede de opgebouwde TCP-verbindingen, beide met het bijbehorende proces. Het is een momentopname. Vergelijk de uitvoer met wat het platform rapporteert. Een verbinding die je hier ziet, maar die niet in het platform staat, is een signaal om de agent of de observatieperiode na te lopen.

## Veelgemaakte fouten

- **Afdwingen voordat je observeert**: zonder volledige observatieperiode mist het beleid verkeer dat alleen periodiek plaatsvindt, zoals back-ups of maandrapporten.
- **Beheerverkeer vergeten**: DNS, NTP, logging en beheertoegang moeten in het beleid staan. Anders blokkeer je jezelf.
- **Te grove clusters**: alle webservers in één groep maken het beleid ruim. Splits groepen op rol en omgeving.
- **Tijdelijke poorten verkeerd opnemen**: een client gebruikt telkens een andere bronpoort. Baseer regels op de poort van de dienst. Sommige diensten kiezen zelf dynamische poorten en hebben een poortbereik nodig.

## Controle achteraf

Controleer na het aanzetten van enforcement of de applicatie werkt zoals voorheen, of het platform geen onverwacht geblokkeerde verbindingen meldt en of de beleidswijziging is vastgelegd. Herhaal `sudo ss -tnp` op een workload om te zien dat de verwachte verbindingen nog bestaan. Gaat er iets mis, schakel dan enforcement voor die applicatie weer uit en analyseer de geblokkeerde stromen.
