package com.ciu.sys.Repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.ciu.sys.Model.StudentClass;

import jakarta.persistence.LockModeType;

@Repository
public interface StudentClassRepository extends JpaRepository<StudentClass, Long> {

  @Query("SELECT DISTINCT sc.group FROM StudentClass sc WHERE sc.group IS NOT NULL AND sc.active = true")
  List<String> findDistinctGroups();

  @Query("SELECT sc FROM StudentClass sc WHERE sc.group = :group AND sc.active = true")
  List<StudentClass> findByGroup(String group);

  @Query("SELECT sc FROM StudentClass sc WHERE sc.group = :group")
  List<StudentClass> findAllByGroup(String group);

  @Query("SELECT sc FROM StudentClass sc WHERE sc.active = true")
  List<StudentClass> findByActiveTrue();

  // Locks every active section of a program (e.g. "ITB%") so concurrent
  // enrollments cannot grab the last free seat in the same class.
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT sc FROM StudentClass sc WHERE sc.active = true AND sc.group LIKE CONCAT(:prefix, '%') ORDER BY sc.section ASC")
  List<StudentClass> lockByPrefix(@Param("prefix") String prefix);

}