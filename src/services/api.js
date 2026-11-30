import axios from "axios";
import { API_URL } from "../config";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 90000, // a IA pode levar alguns segundos para responder
});
