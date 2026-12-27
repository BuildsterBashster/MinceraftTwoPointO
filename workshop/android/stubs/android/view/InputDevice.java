package android.view;
public final class InputDevice implements android.os.Parcelable {
    public static final int SOURCE_CLASS_POINTER = 0x00000002, SOURCE_GAMEPAD = 0x00000401, SOURCE_JOYSTICK = 0x01000010;
    public static int[] getDeviceIds() { throw new RuntimeException("Stub!"); }
    public static InputDevice getDevice(int id) { throw new RuntimeException("Stub!"); }
    public boolean isVirtual() { throw new RuntimeException("Stub!"); }
    public int getSources() { throw new RuntimeException("Stub!"); }
    public int getVendorId() { throw new RuntimeException("Stub!"); }
    public int getProductId() { throw new RuntimeException("Stub!"); }
    public android.hardware.SensorManager getSensorManager() { throw new RuntimeException("Stub!"); }
    public int describeContents() { return 0; }
    public void writeToParcel(android.os.Parcel out, int flags) { }
}
