package android.view;
public abstract class Window {
    public WindowInsetsController getInsetsController() { throw new RuntimeException("Stub!"); }
    public void setDecorFitsSystemWindows(boolean fits) { throw new RuntimeException("Stub!"); }
    public void addFlags(int flags) { throw new RuntimeException("Stub!"); }
    public void clearFlags(int flags) { throw new RuntimeException("Stub!"); }
    public final WindowManager.LayoutParams getAttributes() { throw new RuntimeException(); }
    public void setAttributes(WindowManager.LayoutParams a) { throw new RuntimeException(); }
}
