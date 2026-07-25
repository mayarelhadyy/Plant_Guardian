# Plant Guardian Dashboard Testing

## Verify threshold control

1. In HiveMQ Test Client, subscribe to:

```text
plant_guardian/plant-01/cmd/config
```

2. Move and release the dashboard threshold slider.
3. Confirm that a JSON message arrives containing the selected integer `threshold`.
4. To simulate ESP32 confirmation, publish this to `plant_guardian/plant-01/state`:

```json
{"moisturePct":42,"pump":"off","mode":"auto","threshold":40,"lastWatering":null,"cycle":0}
```

Use the same threshold value selected in the dashboard.

## Verify manual duration

1. Subscribe to:

```text
plant_guardian/plant-01/cmd/pump
```

2. Set Manual watering duration to `7`.
3. Press Water Now and confirm.
4. Verify the received payload contains:

```json
{"action":"water","durationSec":7}
```

5. Simulate pump confirmation by publishing to `plant_guardian/plant-01/state`:

```json
{"moisturePct":42,"pump":"on","mode":"manual","threshold":35,"lastWatering":null,"cycle":0}
```

The command feedback should change to confirmed.
