package com.ciu.sys.Controller;

import java.util.Map;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ciu.sys.Service.DashboardService;

@RestController
@RequestMapping("/api/admin/dashboard")
public class DashboardController {

  @Autowired
  private DashboardService dashboardService;

  @GetMapping("/stats")
  public Map<String, Object> getDashboardStats() {
    return dashboardService.getStats();
  }

  @GetMapping("/attendance/student")
  public List<Map<String, Object>> getAttendanceStudent() {
    return dashboardService.getAttendanceStudent();
  }

  @GetMapping("/attendance/teacher")
  public List<Map<String, Object>> getAttendanceTeacher() {
    return dashboardService.getAttendanceTeacher();
  }

  @GetMapping("/income")
  public Map<String, Object> getIncomeData() {
    return dashboardService.getIncomeData();
  }

  @GetMapping("/earnings")
  public List<Map<String, Object>> getEarningData() {
    return dashboardService.getEarningData();
  }

  @GetMapping("/fee-groups")
  public List<String> getFeeGroupData() {
    return dashboardService.getFeeGroupData();
  }

  @GetMapping("/fee-groups/{group}")
  public List<Map<String, Object>> getFeeMemberData(@PathVariable String group) {
    return dashboardService.getFeeMemberData(group);
  }

  @GetMapping("/classes")
  public ResponseEntity<?> getClasses() {
    return ResponseEntity.ok(dashboardService.getClasses());
  }

  @GetMapping("/classes/{code}/students")
  public List<Map<String, Object>> getStudentByClassCode(@PathVariable String code) {
    return dashboardService.getStudentsByClassCode(code);
  }

}
