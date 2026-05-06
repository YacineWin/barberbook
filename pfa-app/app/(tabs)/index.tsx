import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { supabase } from '@/lib/supabase';
import { useAuth } from '@/providers/AuthProvider';

type Barber = {
  id: string;
  display_name: string | null;
  location: string | null;
  price: number | null;
  rating: number | null;
};

export default function HomeScreen() {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBarbers = async () => {
    setError('');

    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('id, display_name, location, price, rating')
      .eq('role', 'barber')
      .eq('barber_status', 'approved')
      .order('display_name', { ascending: true });

    if (fetchError) {
      setError(fetchError.message);
      return;
    }

    setBarbers(data ?? []);
  };

  useEffect(() => {
    setLoading(true);
    loadBarbers().finally(() => setLoading(false));
  }, []);

  const pendingNotice =
    profile?.role === 'barber' && profile.barber_status !== 'approved'
      ? 'Your barber profile is pending admin approval.'
      : '';

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Book a fresh cut</Text>
          <Text style={styles.subtitle}>Pick a barber and reserve a time</Text>
        </View>
        <Pressable onPress={signOut} style={styles.signOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>

      {pendingNotice ? <Text style={styles.notice}>{pendingNotice}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      ) : (
        <FlatList
          data={barbers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <Text style={styles.empty}>No approved barbers yet. Check back soon.</Text>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() => router.push(`/barbers/${item.id}`)}>
              <View>
                <Text style={styles.cardTitle}>{item.display_name || 'Barber'}</Text>
                <Text style={styles.cardSub}>{item.location || 'Location not set'}</Text>
              </View>
              <View style={styles.cardMeta}>
                <Text style={styles.price}>{item.price ? `${item.price} DT` : 'Price N/A'}</Text>
                <Text style={styles.rating}>{item.rating ? `Rating ${item.rating}` : 'New'}</Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f7f7f7',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 2,
  },
  subtitle: {
    color: '#666',
  },
  signOut: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#111',
  },
  signOutText: {
    fontWeight: '600',
    color: '#111',
  },
  list: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  cardSub: {
    color: '#666',
    marginTop: 4,
  },
  cardMeta: {
    alignItems: 'flex-end',
  },
  price: {
    fontWeight: '600',
  },
  rating: {
    color: '#666',
    marginTop: 6,
  },
  empty: {
    textAlign: 'center',
    marginTop: 30,
    color: '#666',
  },
  notice: {
    backgroundColor: '#fff8e1',
    borderRadius: 10,
    padding: 10,
    color: '#7a5c00',
    marginBottom: 10,
  },
  error: {
    color: '#b00020',
    marginBottom: 10,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
});
