import { useState, useEffect, useCallback } from "react";
import { Client } from "@/types/client";

const STORAGE_KEY = "iptv_clients";

const SAMPLE_CLIENTS: Client[] = [
  {
    id: "1",
    name: "João Silva",
    phone: "(11) 99999-1234",
    email: "joao@email.com",
    plan: "Premium",
    devices: 3,
    username: "joaosilva",
    password: "senha123",
    startDate: "2025-01-15",
    expirationDate: "2026-02-25",
    notes: "Cliente VIP",
    createdAt: "2025-01-15T10:00:00Z",
  },
  {
    id: "2",
    name: "Maria Souza",
    phone: "(21) 98888-5678",
    email: "maria@email.com",
    plan: "Standard",
    devices: 2,
    username: "mariasouza",
    password: "maria456",
    startDate: "2025-12-01",
    expirationDate: "2026-02-22",
    notes: "",
    createdAt: "2025-12-01T10:00:00Z",
  },
  {
    id: "3",
    name: "Carlos Oliveira",
    phone: "(31) 97777-9012",
    email: "carlos@email.com",
    plan: "Basic",
    devices: 1,
    username: "carlos_tv",
    password: "carlos789",
    startDate: "2025-08-10",
    expirationDate: "2026-02-10",
    notes: "Reclamou do sinal",
    createdAt: "2025-08-10T10:00:00Z",
  },
];

export function useClients() {
  const [clients, setClients] = useState<Client[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_CLIENTS));
      return SAMPLE_CLIENTS;
    } catch {
      return SAMPLE_CLIENTS;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
  }, [clients]);

  const addClient = useCallback((client: Omit<Client, "id" | "createdAt">) => {
    const newClient: Client = {
      ...client,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setClients((prev) => [newClient, ...prev]);
    return newClient;
  }, []);

  const updateClient = useCallback((id: string, updates: Partial<Client>) => {
    setClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
  }, []);

  const deleteClient = useCallback((id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return { clients, addClient, updateClient, deleteClient };
}
