---
id: voorbeeld-dns-cache-legen
title: DNS-cache legen in Windows
category: windows
subcategory: Netwerk op de client
description: Leegt de lokale DNS-resolvercache van een Windows-client.
kind: command
platform: Windows 10/11
difficulty: beginner
tech: [Windows, CMD]
tags: [dns, cache, ipconfig]
wp: [B1-K1-W1]
related: []
status: unverified
errorcodes: []
---
## Wanneer gebruik je dit

Een naam verwijst nog naar een oud IP-adres, terwijl de DNS-server al het nieuwe adres geeft.

## Commando

```cmd change
ipconfig /flushdns
```

Het commando leegt alleen de lokale cache.

> [!VERIFIEER] Voorbeeldartikel. Niet gecontroleerd tegen officiële documentatie.
