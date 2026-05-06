import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/lib/supabase';

type RoleOption = 'user' | 'barber';

export default function SignUpScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [role, setRole] = useState<RoleOption>('user');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const onSubmit = async () => {
    setError('');
    setNotice('');
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message);
      return;
    }

    const userId = data.user?.id;
    if (userId) {
      const updates: Record<string, string | number | null> = {
        display_name: displayName.trim() || null,
      };

      if (role === 'barber') {
        updates.role = 'barber';
        updates.barber_status = 'pending';
        updates.location = location.trim() || null;
        const trimmedPrice = price.trim();
        const parsedPrice = trimmedPrice ? Number(trimmedPrice) : Number.NaN;
        updates.price = Number.isFinite(parsedPrice) ? parsedPrice : null;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);

      if (updateError) {
        setError(updateError.message);
        setLoading(false);
        return;
      }
    }

    setLoading(false);
    setNotice('Account created. You can sign in now.');
    router.replace('/(auth)/sign-in');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create account</Text>
      <Text style={styles.subtitle}>Choose your role and get started</Text>

      <View style={styles.roleRow}>
        <Pressable
          style={[styles.roleButton, role === 'user' && styles.roleButtonActive]}
          onPress={() => setRole('user')}>
          <Text style={[styles.roleText, role === 'user' && styles.roleTextActive]}>User</Text>
        </Pressable>
        <Pressable
          style={[styles.roleButton, role === 'barber' && styles.roleButtonActive]}
          onPress={() => setRole('barber')}>
          <Text style={[styles.roleText, role === 'barber' && styles.roleTextActive]}>
            Barber
          </Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Display name"
        value={displayName}
        onChangeText={setDisplayName}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {role === 'barber' ? (
        <>
          <TextInput
            style={styles.input}
            placeholder="Location"
            value={location}
            onChangeText={setLocation}
          />
          <TextInput
            style={styles.input}
            placeholder="Price (e.g. 15)"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
          />
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <Pressable style={styles.button} onPress={onSubmit} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
      </Pressable>

      <Text style={styles.footer}>
        Already have an account?{' '}
        <Link href="/(auth)/sign-in" style={styles.link}>
          Sign in
        </Link>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: '#666',
    marginBottom: 20,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  roleButtonActive: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  roleText: {
    color: '#333',
    fontWeight: '600',
  },
  roleTextActive: {
    color: '#fff',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#111',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  footer: {
    marginTop: 16,
    color: '#666',
  },
  link: {
    color: '#111',
    fontWeight: '600',
  },
  error: {
    color: '#b00020',
    marginBottom: 8,
  },
  notice: {
    color: '#0a6c2f',
    marginBottom: 8,
  },
});
