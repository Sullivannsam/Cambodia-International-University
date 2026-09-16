package com.ciu.sys.Model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.Data;

@Entity
@Data
@Table(name = "tb_schedule")
public class Schedule {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "Major")
  private String major;

  @Column(name = "Degree")
  private String degree;

  @Column(name = "FieldName")
  private String field;

  @Column(name = "Level")
  private String level;

  @Column(name = "Semester")
  private String semester;

  @Column(name = "Day")
  private String day;

  @Column(name = "StartDay")
  private String startDay;

  @Column(name = "EndDay")
  private String endDay;

  @Column(name = "Time")
  private String time;

  @Column(name = "Course")
  private String course;

  @Column(name = "Subject")
  private String subject;

  @Column(name = "Room")
  private String room;

  @Column(name = "Instructor")
  private String instructor;

  @Column(name = "Teacher")
  private String teacher;

  @Column(name = "JoinCode")
  private String joinCode;

  @Column(name = "Section")
  private Integer section = 1;

  @Column(name = "Capacity")
  private Integer capacity = 30;

  @Column(name = "Shift")
  private String shift;

  // Computed on read (number of students in this class), never persisted.
  @Transient
  private Integer enrolled = 0;

  @Column(name = "IsActive")
  private boolean active = true;

}