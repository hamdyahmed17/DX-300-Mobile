// Ambient type declarations for DX-300 Mobile
// Allows IDE type checking without requiring local node_modules installation

declare module 'react' {
  export type ReactNode = any;
  export type ComponentType<P = any> = any;
  export type Fragment = any;
  export const Fragment: any;
  export class Component<P = any, S = any> {
    props: P;
    state: S;
    setState(state: any): void;
    render(): any;
  }
  export function useState<T>(init: T | (() => T)): [T, (val: T | ((prev: T) => T)) => void];
  export function useEffect(effect: () => any, deps?: any[]): void;
  export function useRef<T = any>(init?: T): { current: T };
  export function useCallback<T extends (...args: any[]) => any>(fn: T, deps: any[]): T;
  export function useMemo<T>(factory: () => T, deps: any[]): T;
  export function createContext<T = any>(defaultValue?: any): any;
  export function useContext(context: any): any;
  export function registerRootComponent(component: any): void;
  const React: any;
  export default React;
}

declare module 'react/jsx-runtime' {
  export const jsx: any;
  export const jsxs: any;
  export const Fragment: any;
}

declare module 'react/jsx-dev-runtime' {
  export const jsxDEV: any;
  export const Fragment: any;
}

declare module 'react-native' {
  export const View: any;
  export const Text: any;
  export const StyleSheet: { create: (styles: any) => any; absoluteFillObject: any };
  export const TouchableOpacity: any;
  export const FlatList: any;
  export const ScrollView: any;
  export const Modal: any;
  export const TextInput: any;
  export const Switch: any;
  export const Animated: any;
  export const Linking: { openURL: (url: string) => Promise<any> };
  export const Alert: { alert: (...args: any[]) => void };
  export function useWindowDimensions(): { width: number; height: number };
}

declare module 'expo' {
  export function registerRootComponent(component: any): void;
}

declare module 'expo-status-bar' {
  export const StatusBar: any;
}

declare module 'react-native-safe-area-context' {
  export const SafeAreaProvider: any;
  export const SafeAreaView: any;
}

declare module 'react-native-gesture-handler' {
  export const GestureHandlerRootView: any;
}

declare module '@react-navigation/native' {
  export const NavigationContainer: any;
  export const DefaultTheme: any;
}

declare module '@react-navigation/bottom-tabs' {
  export function createBottomTabNavigator(): {
    Navigator: any;
    Screen: any;
  };
}

declare module '@shopify/react-native-skia' {
  export const Canvas: any;
  export const Group: any;
  export const Circle: any;
  export const Line: any;
  export const Path: any;
  export const Skia: {
    Path: { Make: () => any };
    Paint: () => any;
    Color: (color: string) => any;
    Shader: {
      MakeRadialGradient: (...args: any[]) => any;
      MakeLinearGradient: (...args: any[]) => any;
    };
  };
  export const Paint: any;
}

declare module 'react-native-maps' {
  export type MapView = any;
  export const Marker: any;
  export const Polyline: any;
  export const Circle: any;
  export const PROVIDER_GOOGLE: any;
  const MapView: any;
  export default MapView;
}

declare module '@react-native-async-storage/async-storage' {
  const AsyncStorage: {
    getItem: (key: string) => Promise<string | null>;
    setItem: (key: string, val: string) => Promise<void>;
    removeItem: (key: string) => Promise<void>;
  };
  export default AsyncStorage;
}

declare module 'expo-location' {
  export const Accuracy: { High: number };
  export function requestForegroundPermissionsAsync(): Promise<{ status: string }>;
  export function getCurrentPositionAsync(opts?: any): Promise<{ coords: { latitude: number; longitude: number } }>;
}

declare module 'expo-av' {
  export const Audio: {
    Sound: {
      createAsync: (source: any, initialStatus?: any) => Promise<{ sound: { unloadAsync: () => Promise<void> } }>;
    };
  };
}

declare module 'react-native-svg' {
  export const Svg: any;
  export const Circle: any;
  export const Line: any;
  export const Rect: any;
  export const Path: any;
  export const G: any;
  export const Text: any;
  export default Svg;
}

declare namespace JSX {
  interface IntrinsicElements {
    [elemName: string]: any;
  }
  interface Element {}
}
