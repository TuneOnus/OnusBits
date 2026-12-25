import { Image } from 'react-native';
export function Desk() {
  return (
    <Image
      source={require('../../assets/images/desk.png')}
      resizeMode="contain"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
