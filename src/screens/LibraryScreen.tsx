import React, { useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { 
  Appbar, 
  Text, 
  Card, 
  Button, 
  ActivityIndicator, 
  useTheme, 
  Surface, 
  IconButton,
  ProgressBar
} from 'react-native-paper';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { PlexLibrarySection } from '../types/plexLibrary';
import { PlexMetadata } from '../types/plexItems';
import { usePlayerStore } from '../store/playerStore';
import { getPlexImageUrl } from '../utils/plexClient';

export const LibraryScreen = () => {
  const theme = useTheme();
  const { user, logout } = useAuthStore();
  const { 
    servers, 
    libraries, 
    books,
    selectedLibrary,
    selectedBook,
    activeConnectionUri, 
    isLoading, 
    error,
    fetchServers, 
    selectLibrary,
    selectBook,
    clearSelection,
    clearBookSelection
  } = useLibraryStore();
  
  const { 
      playBook, 
      togglePlayPause, 
      seekTo,
      isPlaying, 
      position,
      duration,
      isLoading: isPlayerLoading, 
      currentBook: playerBook 
  } = usePlayerStore();

  useEffect(() => {
    if (user?.authToken) {
      fetchServers(user.authToken);
    }
  }, [user]);

  const formatTime = (millis: number) => {
      if (!millis) return "0:00";
      const totalSeconds = Math.floor(millis / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // Mini Player Component
  const renderMiniPlayer = () => {
      if (!playerBook) return null;
      // Calculate progress for ProgressBar (0 to 1)
      const progress = duration > 0 ? position / duration : 0;

      return (
          <Surface style={styles.miniPlayer} elevation={2}>
              <TouchableOpacity onPress={() => selectBook(playerBook)} activeOpacity={0.9}>
                  <View style={styles.miniPlayerContent}>
                    <View style={{flex: 1}}>
                        <Text variant="titleMedium" numberOfLines={1}>{playerBook.title}</Text>
                        <Text variant="bodySmall" numberOfLines={1}>{playerBook.parentTitle}</Text>
                    </View>
                    <IconButton 
                        icon={isPlaying ? "pause" : "play"} 
                        mode="contained"
                        containerColor={theme.colors.primaryContainer}
                        iconColor={theme.colors.onPrimaryContainer}
                        size={28}
                        onPress={(e) => {
                            e.stopPropagation(); // Prevent opening detail view when toggling play
                            togglePlayPause();
                        }} 
                    />
                  </View>
                  <ProgressBar progress={progress} color={theme.colors.primary} style={{height: 2}} />
              </TouchableOpacity>
          </Surface>
      );
  };

  const renderLibraryItem = ({ item }: { item: PlexLibrarySection }) => (
    <Card 
        style={styles.libraryCard} 
        onPress={() => selectLibrary(item)}
        mode="outlined"
    >
        <Card.Title 
            title={item.title} 
            subtitle={item.type} 
            left={(props) => <IconButton {...props} icon="bookshelf" />}
        />
    </Card>
  );

  const renderBookItem = ({ item }: { item: PlexMetadata }) => {
    const imageUrl = item.thumb && activeConnectionUri && user?.authToken 
        ? getPlexImageUrl(activeConnectionUri, item.thumb, 300, 300, user.authToken) 
        : null;

    return (
        <Card 
            style={styles.bookCard} 
            onPress={() => selectBook(item)}
            mode="elevated"
        >
            {imageUrl ? (
                <Card.Cover source={{ uri: imageUrl }} style={styles.bookCover} />
            ) : (
                <View style={[styles.bookCover, { backgroundColor: theme.colors.surfaceVariant }]} />
            )}
            <Card.Content style={styles.bookContent}>
                <Text variant="titleSmall" numberOfLines={1}>{item.title}</Text>
                <Text variant="bodySmall" numberOfLines={1} style={{color: theme.colors.onSurfaceVariant}}>
                    {item.parentTitle}
                </Text>
            </Card.Content>
        </Card>
    );
  };

  // 3. Detail View: Selected Book
  if (selectedBook && activeConnectionUri && user?.authToken) {
       const largeImageUrl = selectedBook.thumb 
        ? getPlexImageUrl(activeConnectionUri, selectedBook.thumb, 600, 600, user.authToken) 
        : null;
       
       const isCurrent = playerBook?.ratingKey === selectedBook.ratingKey;

       return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header elevated>
                <Appbar.BackAction onPress={clearBookSelection} />
                <Appbar.Content title={selectedLibrary?.title || "Library"} />
            </Appbar.Header>
            
            <View style={styles.detailContainer}>
                 <Surface style={styles.detailImageSurface} elevation={4}>
                    {largeImageUrl ? (
                        <Image 
                            source={{ uri: largeImageUrl }} 
                            style={styles.detailImage} 
                            resizeMode="cover"
                        />
                    ) : (
                         <View style={[styles.detailImage, { backgroundColor: theme.colors.surfaceVariant }]} />
                    )}
                 </Surface>
                 
                 <Text variant="headlineSmall" style={{textAlign: 'center', marginTop: 16}}>
                    {selectedBook.title}
                 </Text>
                 <Text variant="titleMedium" style={{textAlign: 'center', color: theme.colors.secondary}}>
                    {selectedBook.parentTitle}
                 </Text>
                 
                 <Text variant="bodyMedium" style={{textAlign: 'center', marginVertical: 20, paddingHorizontal: 20}}>
                    {selectedBook.summary}
                 </Text>
                 
                 <View style={styles.playButtonContainer}>
                      {isCurrent && (
                          <View style={styles.progressContainer}>
                              <Text variant="labelSmall">{formatTime(position)}</Text>
                              <Slider
                                  style={styles.slider}
                                  minimumValue={0}
                                  maximumValue={duration}
                                  value={position}
                                  minimumTrackTintColor={theme.colors.primary}
                                  maximumTrackTintColor={theme.colors.surfaceVariant}
                                  thumbTintColor={theme.colors.primary}
                                  onSlidingComplete={seekTo}
                              />
                              <Text variant="labelSmall">{formatTime(duration)}</Text>
                          </View>
                      )}

                     {isPlayerLoading && isCurrent ? (
                         <ActivityIndicator animating={true} color={theme.colors.primary} />
                     ) : (
                         <Button 
                            mode="contained" 
                            icon={isCurrent && isPlaying ? "pause" : "play"}
                            onPress={() => {
                                if (isCurrent) {
                                    togglePlayPause();
                                } else {
                                    playBook(selectedBook, activeConnectionUri, user.authToken);
                                }
                            }}
                            contentStyle={{height: 48}}
                         >
                            {isCurrent && isPlaying ? "Pause" : "Play Audiobook"}
                         </Button>
                     )}
                 </View>
            </View>
            {renderMiniPlayer()}
        </View>
       )
  }

  // If a library is selected, show Books
  if (selectedLibrary) {
      return (
        <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
            <Appbar.Header elevated>
                <Appbar.BackAction onPress={clearSelection} />
                <Appbar.Content title={selectedLibrary.title} />
            </Appbar.Header>

            {isLoading ? (
                <ActivityIndicator size="large" style={{marginTop: 50}} color={theme.colors.primary} />
            ) : (
                <FlatList
                    data={books}
                    keyExtractor={(item) => item.ratingKey}
                    renderItem={renderBookItem}
                    numColumns={3}
                    contentContainerStyle={styles.gridContainer}
                    ListEmptyComponent={
                        <Text style={{textAlign: 'center', marginTop: 50}}>No audiobooks found.</Text>
                    }
                />
            )}
            {renderMiniPlayer()}
        </View>
      );
  }

  // Otherwise show Library List
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Appbar.Header elevated>
        <Appbar.Content title="Epilogue" />
        <Appbar.Action icon="logout" onPress={logout} iconColor={theme.colors.error} />
      </Appbar.Header>
      
      {/* Debug Info */}
      <View style={{padding: 10}}>
          {error && <Text style={{color: theme.colors.error}}>Error: {error}</Text>}
      </View>
      
      {isLoading ? (
        <ActivityIndicator size="large" style={{marginTop: 50}} color={theme.colors.primary} />
      ) : (
        <FlatList
          data={libraries}
          keyExtractor={(item) => item.key}
          renderItem={renderLibraryItem}
          contentContainerStyle={{padding: 10}}
          ListEmptyComponent={
            <Text style={{textAlign: 'center', marginTop: 50}}>
                No libraries found in {servers.length} servers.
            </Text>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  libraryCard: {
      marginBottom: 10,
  },
  // Grid Styles
  gridContainer: {
      padding: 5,
      paddingBottom: 80, // Space for miniplayer
  },
  bookCard: {
      flex: 1/3,
      margin: 4,
  },
  bookCover: {
      height: 120, 
  },
  bookContent: {
      paddingVertical: 5,
      paddingHorizontal: 5,
  },
  // Detail Styles
  detailContainer: {
      flex: 1,
      alignItems: 'center',
      paddingTop: 20,
  },
  detailImageSurface: {
      borderRadius: 12,
      elevation: 4,
  },
  detailImage: {
      width: 200,
      height: 200,
      borderRadius: 12,
  },
  playButtonContainer: {
      width: '80%',
      marginTop: 20,
  },
  progressContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 20,
      width: '100%',
  },
  slider: {
      flex: 1,
      height: 40,
      marginHorizontal: 10,
  },
  miniPlayer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      padding: 0,
  },
  miniPlayerContent: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 10,
  }
});
