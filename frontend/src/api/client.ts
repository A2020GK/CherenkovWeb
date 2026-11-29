import axios from "axios";

export const apiClient = axios.create({
  baseURL: `http://${window.location.hostname}:8000`,
  headers: {
    "Content-Type": "application/json",
  },
});
