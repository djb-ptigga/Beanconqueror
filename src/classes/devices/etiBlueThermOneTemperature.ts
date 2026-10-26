import { PeripheralData } from './ble.types';
import { Logger } from './common/logger';
import { TemperatureDevice } from './temperatureBluetoothDevice';

declare var ble: any;

/**
 * ETI Ltd BlueTherm One LE (model 292-911).
 * Advertises as '<serial number> BlueTherm One', e.g. '23435084 BlueTherm One'.
 * Shares the ETI service with the ThermaQ Blue, but has a single probe channel.
 * Once notifications are enabled the reading is streamed roughly once a second,
 * no command needs to be written first.
 */
export class ETIBlueThermOneTemperature extends TemperatureDevice {
  public static DEVICE_NAME = 'BLUETHERM';
  public static TEMPERATURE_SERVICE_UUID =
    '45544942-4c55-4554-4845-524db87ad700';
  public static TEMPERATURE_CHAR_UUID = '45544942-4c55-4554-4845-524db87ad701';
  // Notifies 0x01 0x00 when the button on the device is pressed (not used)
  public static BUTTON_CHAR_UUID = '45544942-4c55-4554-4845-524db87ad705';

  private logger: Logger;

  constructor(data: PeripheralData) {
    super(data);
    this.connect();
    this.logger = new Logger('ETIBlueThermOneTemperatureSensor');
  }

  public static test(device: any): boolean {
    return (
      device &&
      device.name &&
      device.name.toUpperCase().includes(ETIBlueThermOneTemperature.DEVICE_NAME)
    );
  }

  public connect() {
    this.attachNotification();
  }

  public disconnect() {
    this.deattachNotification();
  }

  private attachNotification() {
    ble.startNotification(
      this.device_id,
      ETIBlueThermOneTemperature.TEMPERATURE_SERVICE_UUID,
      ETIBlueThermOneTemperature.TEMPERATURE_CHAR_UUID,

      async (_data: any) => {
        this.parseStatusUpdate(new Float32Array(_data));
      },

      (_data: any) => {},
    );
  }

  /**
   * BlueTherm One temperature data is a 4 byte Little Endian IEEE 754 float in degrees C
   * @param temperatureRawStatus The raw byte array retreived from BLE.
   */
  private parseStatusUpdate(temperatureRawStatus: Float32Array) {
    this.logger.log(
      'temperatureRawStatus received is: ' + temperatureRawStatus,
    );

    // The device's own display shows one decimal place
    const temperature: any = temperatureRawStatus[0].toFixed(1);
    this.logger.log('temperature is: ' + temperature);

    this.setTemperature(temperature, temperatureRawStatus);
  }

  private deattachNotification() {
    ble.stopNotification(
      this.device_id,
      ETIBlueThermOneTemperature.TEMPERATURE_SERVICE_UUID,
      ETIBlueThermOneTemperature.TEMPERATURE_CHAR_UUID,
      (e: any) => {},
      (e: any) => {},
    );
  }
}
