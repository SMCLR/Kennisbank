---
id: multicast-igmp-snooping-querier
title: Multicast op een LAN: IGMP-snooping en querier troubleshooten
category: netwerken
subcategory: Multicast
description: Diagnoseer waarom multicastontvangers wel of geen verkeer ontvangen op een geswitcht LAN.
kind: troubleshooting
platform: Ethernet-LAN, leveranciersneutraal
difficulty: gemiddeld
tech: [Ethernet, IP-multicast, IGMP]
tags: [multicast, igmp, snooping, querier]
related: [wireshark-tcpdump-filters, netwerkmonitoring-zabbix-prtg-pingsweep]
status: general
source: RFC 4541 - IGMP and MLD Snooping Switches Considerations | https://www.rfc-editor.org/rfc/rfc4541 | general | 2026-12-01
---
## Doel en werking

Een multicastzender stuurt één IP-datastroom naar een multicastgroep. Ontvangers melden zich met IGMP bij hun lokale netwerk. Een switch met IGMP-snooping observeert die meldingen en beperkt multicastframes tot poorten waar ontvangers zijn gemeld. Zonder bruikbare snooping-informatie kan multicast ongewenst over veel poorten worden geflood, of juist een ontvanger niet bereiken.

Een IGMP-querier verstuurt periodiek queries zodat de switch de groepslidmaatschappen kan bijhouden. In een VLAN moet de querierfunctie aanwezig en bereikbaar zijn. Welke apparatuur de querier levert en hoe die wordt ingesteld hangt af van het netwerkontwerp en de leverancier.

## Diagnosevolgorde

1. Leg vast welke VLAN/subnet, bron, multicastgroep, UDP-poort en ontvanger(s) betrokken zijn. Controleer of bron en ontvangers in het bedoelde multicastdomein zitten.
2. Controleer de zender afzonderlijk: is de applicatie actief, verstuurt die naar het verwachte groepsadres en gebruikt die de afgesproken interface?
3. Controleer aan de ontvangerzijde of de applicatie zich daadwerkelijk bij de groep aanmeldt. Een luisterende socket alleen bewijst niet altijd dat het netwerk een membershipmelding heeft ontvangen.
4. Controleer op de switch de snoopingstatus en de groeps-/poorttabel voor het VLAN. Zoek de receiverpoort en controleer of de uplink richting de zender of multicastrouter bekend is.
5. Controleer of in het VLAN een querier actief is en of queries en membershiprapporten de relevante segmenten kunnen bereiken. Controleer ook VLAN-trunks en eventuele ACL's of multicastbeperkingen.
6. Vergelijk een gecontroleerde capture op zender- en ontvangerzijde. Bepaal of de stream niet wordt verzonden, op een tussenliggende hop verdwijnt, of wel aankomt maar door de applicatie niet wordt verwerkt.
7. Test na een wijziging met één zender en één ontvanger. Controleer opnieuw membership, switchtabel en ontvangst; laat daarna de applicatie-eigenaar de functionele werking bevestigen.

## Symptomen interpreteren

| Waarneming | Mogelijke richting |
|---|---|
| Geen membershipmelding zichtbaar | Ontvangerapplicatie, hostfirewall of lokale netwerkstack |
| Membership bestaat maar groepstabel ontbreekt | Snoopingverwerking, querierstatus of VLAN-mapping |
| Groep en poort staan in tabel, maar geen pakket bij ontvanger | Upstream-pad, router/ACL, VLAN-trunk of zenderinterface |
| Verkeer bereikt host maar applicatie ontvangt niets | Groepsadres, poort, socketbinding of applicatiefilter |
| Multicast verschijnt op veel accesspoorten | Snooping uitgeschakeld, geen bruikbare membershipstatus of productafhankelijk floodgedrag |

> [!LET OP] Wijzig snooping of querierinstellingen niet op basis van één symptoom. Multicast-routering en Layer 2-snooping zijn verschillende functies; een wijziging kan meerdere diensten in het VLAN raken.

## Registratie en afronding

Noteer VLAN, groep, bron, ontvangende poorten, querierlocatie, meetpunten en tijdstip. Leg de oorspronkelijke en gewijzigde toestand vast, plus een rollbackstap. Sluit pas wanneer de ontvanger de bedoelde stroom tijdens een representatieve test ontvangt en de netwerkmonitoring geen nieuwe afwijking laat zien.

***

---
id: cisco-local-span-packetcapture
title: Cisco Catalyst local SPAN instellen voor packet capture
category: cisco
subcategory: Switching
description: Spiegel verkeer van een bronpoort naar een dedicated capturepoort met een lokale SPAN-sessie.
kind: procedure
platform: Cisco Catalyst 9300, IOS XE 17.15; controleer syntaxis voor andere modellen en releases
difficulty: gemiddeld
tech: [Cisco IOS XE, SPAN, Ethernet]
tags: [span, packet-capture, troubleshooting, switch]
related: [cisco-show-interfaces-foutteller, wireshark-tcpdump-filters, cisco-show-commandos-spiekbrief]
status: official
source: Cisco Catalyst 9300 Series Switches - Network Management Configuration Guide, Release 17.15 | https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst9300/software/release/17-15/configuration_guide/nmgmt/b_1715_nmgmt_9300_cg.pdf | official | 2026-12-01
---
## Wanneer local SPAN gebruiken

Local Switched Port Analyzer (SPAN) kopieert geselecteerd verkeer binnen één switch naar een monitorbestemming. Een capturelaptop of analyzer leest daar de kopie uit. SPAN is nuttig wanneer een endpointcapture onvoldoende zicht geeft op frames vóór of na de switch.

Kies vooraf een broninterface en richting (`rx`, `tx` of `both`) en een vrije fysieke bestemmingspoort. De bestemmingspoort is voor de capture bedoeld; behandel die niet als een gewone clientpoort. Controleer dat de poort op dezelfde switch staat en dat er geen bestaande sessie onbedoeld wordt overschreven.

## Sessie configureren

Onderstaand voorbeeld spiegelt beide richtingen van poort Gi1/0/10 naar Gi1/0/24. Pas interfacebenamingen aan het apparaat aan. Plan de wijziging, controleer eerst dat sessie 1 niet al in gebruik is en gebruik een goedgekeurde change.

```cisco change admin
configure terminal
monitor session 1 source interface GigabitEthernet1/0/10 both
monitor session 1 destination interface GigabitEthernet1/0/24
end
```

Controleer de sessie en de interface-status voordat je de capture start:

```cisco safe admin
show monitor session 1
show interfaces GigabitEthernet1/0/10
show interfaces GigabitEthernet1/0/24
```

Controleer op de analyzer dat frames van de verwachte bron zichtbaar zijn en dat het capturefilter geen relevant verkeer uitsluit. Een capture op de bestemmingspoort is een kopie: het verandert de forwarding van de bronstroom niet, maar kan wel gevoelige payload bevatten. Beperk toegang en bewaartermijn van capturebestanden.

## Opruimen en troubleshooten

Verwijder de sessie zodra het onderzoek klaar is en bevestig dat de bestemmingspoort weer bruikbaar is volgens het lokale ontwerp.

```cisco change admin
configure terminal
no monitor session 1
end
```

Als de capture leeg is, controleer dan achtereenvolgens: sessienummer en bronpoort, ingestelde richting, fysieke bestemming, link en captureadapter, VLAN/topologie, en of het gezochte verkeer tijdens de capture werkelijk passeert. Bij asymmetrische routes kan één bronpoort slechts één deel van het gesprek tonen. Controleer model- en releasebeperkingen in de platformdocumentatie voordat je een remote of VLAN-SPAN-variant gebruikt.

> [!LET OP] Een SPAN-destination is geen normale accesspoort zolang die als monitorbestemming is toegewezen. Gebruik geen productiepoort waarop een gebruiker of access point is aangesloten.

***

---
id: vsphere-distributed-switch-host-migratie
title: vSphere Distributed Switch: host en VM-netwerk gecontroleerd migreren
category: virtualisatie
subcategory: VMware vSphere
description: Bereid een hostmigratie van een standaard vSwitch naar een Distributed Switch voor en verifieer netwerkconnectiviteit per stap.
kind: procedure
platform: VMware vSphere 8.0; controleer stappen en licentie-/featurevereisten voor de gebruikte release
difficulty: gevorderd
tech: [VMware vSphere, ESXi, vSphere Distributed Switch]
tags: [vsphere, dvs, migratie, vmkernel, uplink]
related: [vsphere-netwerk-vswitch-portgroup, vsphere-concepten-esxi-vcenter, vm-troubleshooting]
status: official
source: vSphere Networking 8.0 | https://d3bql97l1ytoxn.cloudfront.net/app_resources/405778/documentation/1300723_1670493000072_en-US.pdf | official | 2026-12-01
---
## Doel en randvoorwaarden

Een vSphere Distributed Switch (vDS) centraliseert de configuratie van virtuele switching voor aangesloten ESXi-hosts via vCenter. Een migratie kan management-, vMotion-, storage- en VM-verkeer onderbreken. Werk daarom host voor host, houd een bruikbaar beheerpad beschikbaar en voer de wijziging uit binnen een goedgekeurd onderhoudsvenster.

Vooraf:

- Inventariseer per host de fysieke NIC's, standaard vSwitches, port groups, VLAN-ID's en VMkernel-adapters.
- Breng voor iedere service in kaart welke uplinks en VLAN's nodig zijn; controleer redundantie en de fysieke switchconfiguratie.
- Maak op de vDS de benodigde distributed port groups en stel VLAN-beleid, teaming/failover en MTU bewust in.
- Controleer dat vCenter bereikbaar blijft en dat minimaal één managementpad beschikbaar blijft tijdens de overgang.
- Noteer huidige netwerkconfiguratie en een herstelroute. Plan een host tegelijk; migreer niet eerst alle uplinks of managementinterfaces.

## Migratie in gecontroleerde stappen

1. Voeg één host aan de vDS toe zonder zijn bestaande productiepaden meteen te verwijderen.
2. Wijs een fysieke uplink aan een vrije vDS-uplink toe en bevestig linkstatus en de fysieke switchconfiguratie. Houd een tweede pad of out-of-band beheer beschikbaar.
3. Maak of controleer de port groups voor management, vMotion, storage en VM-verkeer. Verifieer VLAN-ID en teamingbeleid tegen het netwerkontwerp.
4. Migreer één niet-kritieke VM of VMkernel-interface als canary. Controleer vanaf de juiste peer dat management, vMotion of applicatieverkeer werkt zoals bedoeld.
5. Migreer de overige VM-netwerken en VMkernel-adapters per functie. Wijzig bij managementverkeer alleen met een expliciet herstelpad; een verkeerde port group of VLAN kan de host uit vCenter verwijderen.
6. Controleer host-, vDS-, uplink- en port-groupstatus. Voer functionele tests uit voor iedere gebruikte verkeersklasse en controleer fysieke switchpoorttellers.
7. Verwijder oude standaard-switchconfiguratie pas nadat alle afhankelijkheden zijn geïnventariseerd en de nieuwe paden stabiel zijn. Werk documentatie en rollbackregistratie bij.

## Validatie en herstel

Valideer ten minste: host blijft beheerd vanuit vCenter, managementinterface is bereikbaar, VMkernel-services hebben peerconnectiviteit, VM's bereiken hun bedoelde gateway/diensten en redundante uplinks gedragen zich volgens ontwerp. Een groene linkstatus alleen bewijst geen correcte VLAN- of end-to-end-connectiviteit.

Bij verlies van connectiviteit: stop de migratie, gebruik out-of-band of lokale console, herstel de laatst bekende werkende uplink/port group en controleer fysieke switch VLAN/trunktoewijzing. Verander niet meerdere lagen tegelijk. Leg tijd, host, adapter, port group en herstelactie vast voordat je de volgende host aanpakt.

> [!WAARSCHUWING] De UI-namen en migratiestappen kunnen tussen vSphere-releases verschillen. Volg de documentatie voor de exact gebruikte release en houd managementconnectiviteit buiten de migratie beschermd.

***

---
id: kubernetes-networkpolicy-pod-isolatie
title: Kubernetes NetworkPolicy gebruiken om Pod-verkeer te beperken
category: virtualisatie
subcategory: Kubernetes
description: Isoleer geselecteerde Pods met ingress- en egressbeleid en controleer of de CNI het beleid daadwerkelijk afdwingt.
kind: procedure
platform: Kubernetes; NetworkPolicy-ondersteuning afhankelijk van CNI-plugin
difficulty: gemiddeld
tech: [Kubernetes, NetworkPolicy, CNI]
tags: [kubernetes, netwerkbeleid, pods, segmentatie]
related: [kubernetes-basisbegrippen-pods-services, docker-netwerken-volumes-persistentie, zero-trust-netwerksegmentatie-microsegmentatie]
status: official
source: Kubernetes Documentation - Network Policies | https://kubernetes.io/docs/concepts/services-networking/network-policies/ | official | 2026-12-01
---
## Wat een NetworkPolicy doet

Een NetworkPolicy selecteert Pods en beschrijft toegestane ingress- en/of egressverbindingen op IP- en poortniveau. Policies combineren additief: voor een geïsoleerde Pod is verkeer toegestaan als ten minste één toepasselijke policy het toestaat. Policies selecteren geen services als object; ze werken op Pod-verkeer.

De CNI-netwerkplugin moet NetworkPolicy ondersteunen en afdwingen. Als de plugin dit niet doet, kan een geaccepteerd manifest zonder het bedoelde filtereffect blijven. Controleer dit eerst in de documentatie van de gebruikte CNI en test in een niet-productie-namespace.

## Voorbeeld: ingress naar een app-Pod beperken

Dit voorbeeld isoleert ingress naar Pods met label `app: api` in de namespace waarin het manifest wordt toegepast. Alleen Pods met `app: frontend` in diezelfde namespace mogen TCP-poort 8080 bereiken. De selectors en poort zijn voorbeeldwaarden; pas ze aan de applicatie aan.

```yaml change
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-ingress-van-frontend
spec:
  podSelector:
    matchLabels:
      app: api
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: frontend
      ports:
        - protocol: TCP
          port: 8080
```

Plan vóór toepassing hoe health checks, monitoring, ingress controllers, DNS en beheerverbindingen worden geraakt. Een `podSelector` zonder `namespaceSelector` selecteert peers in dezelfde namespace. Een allowlist kan daardoor onverwachte blokkades veroorzaken als de applicatie ook afhankelijk is van andere Pods of namespaces.

## Toepassen en controleren

Pas de policy toe via de bestaande deployment- of changeprocedure. Controleer daarna dat de policy in de juiste namespace staat, labels overeenkomen en toegestane én niet-toegestane verbindingen functioneel getest zijn.

```bash safe
kubectl get networkpolicy -n <namespace>
kubectl describe networkpolicy api-ingress-van-frontend -n <namespace>
kubectl get pods -n <namespace> --show-labels
```

Test vanuit een representatieve toegestane frontend-Pod dat de app-poort bereikbaar is en test vanaf een niet-geselecteerde Pod dat die toegang ontbreekt. Controleer tegelijk applicatielogs en CNI-policylogs of metrics indien beschikbaar. Een succesvolle `kubectl apply` bevestigt alleen dat de API het object accepteerde, niet dat dataplane-handhaving werkt.

## Beheer en rollback

Wijzig policies incrementeel en bewaar de vorige manifestversie. Als de applicatie na de wijziging faalt, controleer eerst selectorlabels, namespace, poort/protocol, CNI-ondersteuning en overige afhankelijkheden. Herstel via de goedgekeurde configuratiebron; verwijder niet blind alle namespace policies.

> [!LET OP] NetworkPolicy definieert primair TCP, UDP en waar ondersteund SCTP-regels. Behandeling van ICMP en ander niet-TCP/UDP-verkeer kan per plugin verschillen. Controleer de CNI-documentatie voor exact gedrag.
