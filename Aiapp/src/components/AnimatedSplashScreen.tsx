import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Animated, Dimensions, StatusBar } from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';

const { width, height } = Dimensions.get('window');

interface Props {
  onFinish: () => void;
}

export default function AnimatedSplashScreen({ onFinish }: Props) {
  const containerOpacity = useRef(new Animated.Value(1)).current;
  const videoOpacity = useRef(new Animated.Value(0)).current;
  const videoScale = useRef(new Animated.Value(0.9)).current;
  const [videoError, setVideoError] = useState(false);

  const handleFinish = () => {
    Animated.timing(containerOpacity, {
      toValue: 0,
      duration: 600,
      useNativeDriver: true,
    }).start(() => {
      onFinish();
    });
  };

  useEffect(() => {
    // Safety fallback: if video doesn't load or finish within 5 seconds, transition anyway
    const timeout = setTimeout(() => {
      handleFinish();
    }, 5000);

    return () => clearTimeout(timeout);
  }, []);

  const onPlaybackStatusUpdate = (status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      if (status.didJustFinish) {
        handleFinish();
      }
    } else if (status.error) {
      console.error('Video error:', status.error);
      setVideoError(true);
      handleFinish();
    }
  };

  const onLoad = () => {
    // Fade in the video once it's loaded for a "perfect" look
    Animated.parallel([
      Animated.timing(videoOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(videoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return (
    <Animated.View 
      style={[
        StyleSheet.absoluteFill, 
        { 
          opacity: containerOpacity, 
          zIndex: 99999, 
          backgroundColor: '#FFFFFF' 
        }
      ]}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.container}>
        <Animated.View style={{ 
          opacity: videoOpacity,
          transform: [{ scale: videoScale }],
          width: width * 0.85,
          height: width * 0.85,
        }}>
          <Video
            source={require('../../assets/deltaload.mp4')}
            style={styles.video}
            resizeMode={ResizeMode.CONTAIN}
            shouldPlay
            isLooping={false}
            onPlaybackStatusUpdate={onPlaybackStatusUpdate}
            onLoad={onLoad}
            onError={() => {
              setVideoError(true);
              handleFinish();
            }}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: '100%',
    height: '100%',
  },
});
