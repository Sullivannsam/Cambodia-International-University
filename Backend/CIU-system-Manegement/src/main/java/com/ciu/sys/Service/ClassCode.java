package com.ciu.sys.Service;

import java.util.Map;

// Builds human-readable class codes such as "ITB1" (Information Technology,
// Bachelor, section 1) and "ITD2" (Information Technology, Diploma, section 2).
public final class ClassCode {

  private ClassCode() {
  }

  private static final int DEFAULT_CAPACITY = 30;

  private static final Map<String, String> FIELDS = Map.ofEntries(
      Map.entry("Information Technology", "IT"),
      Map.entry("Software Development", "SD"),
      Map.entry("Cyber Security", "CS"),
      Map.entry("Network Engineering", "NE"),
      Map.entry("Data Analytics", "DA"),
      Map.entry("Marketing", "MKT"),
      Map.entry("Finance", "FIN"),
      Map.entry("Accounting", "ACC"));

  private static final Map<String, String> DEGREES = Map.of(
      "Bachelor", "B",
      "Associate", "A",
      "Diploma", "D",
      "Master", "M");

  public static int defaultCapacity() {
    return DEFAULT_CAPACITY;
  }

  public static String prefix(String field, String degree) {
    String f = isBlank(field) ? "CL"
        : FIELDS.getOrDefault(field, field.replaceAll("\\s+", "").toUpperCase());
    String d = isBlank(degree) ? "X"
        : DEGREES.getOrDefault(degree, degree.substring(0, 1).toUpperCase());
    return f + d;
  }

  public static String of(String field, String degree, int section) {
    return prefix(field, degree) + Math.max(1, section);
  }

  public static int sectionOf(String code, String field, String degree) {
    String p = prefix(field, degree);
    if (code != null && code.toUpperCase().startsWith(p)) {
      try {
        return Math.max(1, Integer.parseInt(code.substring(p.length())));
      } catch (NumberFormatException ignored) {
        // fall through to the default section
      }
    }
    return 1;
  }

  private static boolean isBlank(String v) {
    return v == null || v.trim().isEmpty();
  }
}
