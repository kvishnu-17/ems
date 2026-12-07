CLASS zcl_employee_service DEFINITION
  PUBLIC
  FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.
    TYPES:
      BEGIN OF ty_employee,
        employee_id     TYPE zemployee-employee_id,
        employee_name   TYPE zemployee-employee_name,
        email_address   TYPE zemployee-email_address,
        phone_number    TYPE zemployee-phone_number,
        gender          TYPE zemployee-gender,
        department_id   TYPE zemployee-department_id,
        designation     TYPE zemployee-designation,
        joining_date    TYPE zemployee-joining_date,
        annual_salary   TYPE zemployee-annual_salary,
        currency_code   TYPE zemployee-currency_code,
        employee_status TYPE zemployee-employee_status,
      END OF ty_employee,
      tt_employee TYPE STANDARD TABLE OF ty_employee WITH EMPTY KEY,
      BEGIN OF ty_department,
        department_id   TYPE zdepartment-department_id,
        department_name TYPE zdepartment-department_name,
        manager_name    TYPE zdepartment-manager_name,
        description     TYPE zdepartment-description,
      END OF ty_department,
      tt_department TYPE STANDARD TABLE OF ty_department WITH EMPTY KEY.

    METHODS list_employees
      IMPORTING iv_department_id TYPE zemployee-department_id OPTIONAL
      RETURNING VALUE(rt_employees) TYPE tt_employee
      RAISING zcx_employee_error.
    METHODS get_employee
      IMPORTING iv_employee_id TYPE zemployee-employee_id
      RETURNING VALUE(rs_employee) TYPE ty_employee
      RAISING zcx_employee_error.
    METHODS create_employee
      IMPORTING is_employee TYPE ty_employee
      RAISING zcx_employee_error.
    METHODS update_employee
      IMPORTING is_employee TYPE ty_employee
      RAISING zcx_employee_error.
    METHODS delete_employee
      IMPORTING iv_employee_id TYPE zemployee-employee_id
      RAISING zcx_employee_error.
    METHODS list_departments
      RETURNING VALUE(rt_departments) TYPE tt_department
      RAISING zcx_employee_error.
    METHODS get_department
      IMPORTING iv_department_id TYPE zdepartment-department_id
      RETURNING VALUE(rs_department) TYPE ty_department
      RAISING zcx_employee_error.
    METHODS save_department
      IMPORTING is_department TYPE ty_department
      RAISING zcx_employee_error.
    METHODS delete_department
      IMPORTING iv_department_id TYPE zdepartment-department_id
      RAISING zcx_employee_error.
  PRIVATE SECTION.
    METHODS check_authority
      IMPORTING iv_activity TYPE c LENGTH 2
      RAISING zcx_employee_error.
ENDCLASS.

CLASS zcl_employee_service IMPLEMENTATION.
  METHOD list_employees.
    check_authority( iv_activity = '03' ).
    IF iv_department_id IS INITIAL.
      SELECT employee_id, employee_name, email_address, phone_number, gender,
             department_id, designation, joining_date, annual_salary,
             currency_code, employee_status
        FROM zemployee
        ORDER BY employee_name
        INTO CORRESPONDING FIELDS OF TABLE @rt_employees.
    ELSE.
      SELECT employee_id, employee_name, email_address, phone_number, gender,
             department_id, designation, joining_date, annual_salary,
             currency_code, employee_status
        FROM zemployee
        WHERE department_id = @iv_department_id
        ORDER BY employee_name
        INTO CORRESPONDING FIELDS OF TABLE @rt_employees.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'Z_EMP_SALARY'
      ID 'ACTVT' FIELD '03'.
    IF sy-subrc <> 0.
      LOOP AT rt_employees ASSIGNING FIELD-SYMBOL(<ls_employee>).
        CLEAR: <ls_employee>-annual_salary, <ls_employee>-currency_code.
      ENDLOOP.
    ENDIF.
  ENDMETHOD.

  METHOD get_employee.
    check_authority( iv_activity = '03' ).
    SELECT SINGLE employee_id, employee_name, email_address, phone_number, gender,
                  department_id, designation, joining_date, annual_salary,
                  currency_code, employee_status
      FROM zemployee
      WHERE employee_id = @iv_employee_id
      INTO CORRESPONDING FIELDS OF @rs_employee.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee was not found.'.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'Z_EMP_SALARY'
      ID 'ACTVT' FIELD '03'.
    IF sy-subrc <> 0.
      CLEAR: rs_employee-annual_salary, rs_employee-currency_code.
    ENDIF.
  ENDMETHOD.

  METHOD create_employee.
    check_authority( iv_activity = '01' ).
    IF is_employee-employee_id IS INITIAL OR
       is_employee-employee_name IS INITIAL OR
       is_employee-email_address IS INITIAL OR
       is_employee-department_id IS INITIAL.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee ID, name, email and department are required.'.
    ENDIF.
    SELECT SINGLE department_id
      FROM zdepartment
      WHERE department_id = @is_employee-department_id
      INTO @DATA(lv_department_id).
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'The selected department does not exist.'.
    ENDIF.
    IF is_employee-annual_salary IS NOT INITIAL.
      AUTHORITY-CHECK OBJECT 'Z_EMP_SALARY'
        ID 'ACTVT' FIELD '01'.
      IF sy-subrc <> 0.
        RAISE EXCEPTION TYPE zcx_employee_error
          EXPORTING iv_message = 'You are not authorized to set employee salary.'.
      ENDIF.
    ENDIF.
    DATA(ls_employee) = CORRESPONDING zemployee( is_employee ).
    ls_employee-mandt = sy-mandt.
    GET TIME STAMP FIELD ls_employee-created_at.
    ls_employee-changed_at = ls_employee-created_at.
    INSERT zemployee FROM @ls_employee.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee could not be created; check its key and required fields.'.
    ENDIF.
  ENDMETHOD.

  METHOD update_employee.
    check_authority( iv_activity = '02' ).
    AUTHORITY-CHECK OBJECT 'Z_EMP_SALARY'
      ID 'ACTVT' FIELD '02'.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'You are not authorized to change employee salary.'.
    ENDIF.
    IF is_employee-employee_id IS INITIAL OR
       is_employee-employee_name IS INITIAL OR
       is_employee-email_address IS INITIAL OR
       is_employee-department_id IS INITIAL.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee ID, name, email and department are required.'.
    ENDIF.
    SELECT SINGLE department_id
      FROM zdepartment
      WHERE department_id = @is_employee-department_id
      INTO @DATA(lv_department_id).
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'The selected department does not exist.'.
    ENDIF.
    DATA(ls_employee) = CORRESPONDING zemployee( is_employee ).
    GET TIME STAMP FIELD ls_employee-changed_at.
    UPDATE zemployee FROM @ls_employee.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee could not be updated.'.
    ENDIF.
  ENDMETHOD.

  METHOD delete_employee.
    check_authority( iv_activity = '06' ).
    DELETE FROM zemployee WHERE employee_id = @iv_employee_id.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Employee could not be deleted.'.
    ENDIF.
  ENDMETHOD.

  METHOD list_departments.
    check_authority( iv_activity = '03' ).
    SELECT department_id, department_name, manager_name, description
      FROM zdepartment
      ORDER BY department_name
      INTO CORRESPONDING FIELDS OF TABLE @rt_departments.
  ENDMETHOD.

  METHOD get_department.
    check_authority( iv_activity = '03' ).
    SELECT SINGLE department_id, department_name, manager_name, description
      FROM zdepartment
      WHERE department_id = @iv_department_id
      INTO CORRESPONDING FIELDS OF @rs_department.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Department was not found.'.
    ENDIF.
  ENDMETHOD.

  METHOD save_department.
    check_authority( iv_activity = '02' ).
    IF is_department-department_id IS INITIAL OR
       is_department-department_name IS INITIAL.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Department ID and department name are required.'.
    ENDIF.
    SELECT SINGLE department_id
      FROM zdepartment
      WHERE department_name = @is_department-department_name
        AND department_id <> @is_department-department_id
      INTO @DATA(lv_duplicate_id).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'A department with that name already exists.'.
    ENDIF.
    DATA(ls_department) = CORRESPONDING zdepartment( is_department ).
    ls_department-mandt = sy-mandt.
    GET TIME STAMP FIELD ls_department-changed_at.
    MODIFY zdepartment FROM @ls_department.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Department could not be saved.'.
    ENDIF.
  ENDMETHOD.

  METHOD delete_department.
    check_authority( iv_activity = '06' ).
    SELECT SINGLE @abap_true
      FROM zemployee
      WHERE department_id = @iv_department_id
      INTO @DATA(lv_in_use).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Department is assigned to one or more employees.'.
    ENDIF.
    DELETE FROM zdepartment WHERE department_id = @iv_department_id.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'Department could not be deleted.'.
    ENDIF.
  ENDMETHOD.

  METHOD check_authority.
    AUTHORITY-CHECK OBJECT 'Z_EMP_MGMT'
      ID 'ACTVT' FIELD iv_activity.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_employee_error
        EXPORTING iv_message = 'You are not authorized for this employee management operation.'.
    ENDIF.
  ENDMETHOD.
ENDCLASS.
