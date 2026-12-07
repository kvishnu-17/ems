" Gateway extension outline. Generate the base runtime artifacts in SEGW
" and adapt these methods to the generated entity types and release.
CLASS zcl_zemployee_dpc_ext DEFINITION
  PUBLIC
  INHERITING FROM zcl_zemployee_dpc
  CREATE PUBLIC.
  PUBLIC SECTION.
    METHODS employeeset_get_entityset REDEFINITION.
    METHODS employeeset_get_entity REDEFINITION.
    METHODS employeeset_create_entity REDEFINITION.
    METHODS employeeset_update_entity REDEFINITION.
    METHODS employeeset_delete_entity REDEFINITION.
    METHODS departmentset_get_entityset REDEFINITION.
    METHODS departmentset_get_entity REDEFINITION.
    METHODS departmentset_create_entity REDEFINITION.
    METHODS departmentset_update_entity REDEFINITION.
    METHODS departmentset_delete_entity REDEFINITION.
ENDCLASS.

CLASS zcl_zemployee_dpc_ext IMPLEMENTATION.
  METHOD employeeset_get_entityset.
    " Map the query option to an allow-listed department filter; do not build
    " SQL from raw request text. Apply server-side paging and authorization.
    DATA(lo_service) = NEW zcl_employee_service( ).
    DATA(lt_employees) = lo_service->list_employees( ).
    copy_data_to_ref(
      EXPORTING is_data = lt_employees
      CHANGING  cr_data = er_entityset ).
  ENDMETHOD.

  METHOD employeeset_get_entity.
    DATA(lo_service) = NEW zcl_employee_service( ).
    DATA(lv_employee_id) = CONV zemployee-employee_id(
      it_key_tab[ name = 'EmployeeId' ]-value OPTIONAL ).
    DATA(ls_employee) = lo_service->get_employee( lv_employee_id ).
    copy_data_to_ref(
      EXPORTING is_data = ls_employee
      CHANGING  cr_data = er_entity ).
  ENDMETHOD.

  METHOD employeeset_create_entity.
    DATA ls_employee TYPE zcl_employee_service=>ty_employee.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_employee ).
    NEW zcl_employee_service( )->create_employee( ls_employee ).
    copy_data_to_ref(
      EXPORTING is_data = ls_employee
      CHANGING  cr_data = er_entity ).
  ENDMETHOD.

  METHOD employeeset_update_entity.
    DATA ls_employee TYPE zcl_employee_service=>ty_employee.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_employee ).
    NEW zcl_employee_service( )->update_employee( ls_employee ).
  ENDMETHOD.

  METHOD employeeset_delete_entity.
    DATA(lv_employee_id) = CONV zemployee-employee_id(
      it_key_tab[ name = 'EmployeeId' ]-value OPTIONAL ).
    NEW zcl_employee_service( )->delete_employee( lv_employee_id ).
  ENDMETHOD.

  METHOD departmentset_get_entityset.
    DATA(lo_service) = NEW zcl_employee_service( ).
    DATA(lt_departments) = lo_service->list_departments( ).
    copy_data_to_ref(
      EXPORTING is_data = lt_departments
      CHANGING  cr_data = er_entityset ).
  ENDMETHOD.

  METHOD departmentset_get_entity.
    DATA(lo_service) = NEW zcl_employee_service( ).
    DATA(lv_department_id) = CONV zdepartment-department_id(
      it_key_tab[ name = 'DepartmentId' ]-value OPTIONAL ).
    DATA(ls_department) = lo_service->get_department( lv_department_id ).
    copy_data_to_ref(
      EXPORTING is_data = ls_department
      CHANGING  cr_data = er_entity ).
  ENDMETHOD.

  METHOD departmentset_create_entity.
    DATA ls_department TYPE zcl_employee_service=>ty_department.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_department ).
    NEW zcl_employee_service( )->save_department( ls_department ).
    copy_data_to_ref(
      EXPORTING is_data = ls_department
      CHANGING  cr_data = er_entity ).
  ENDMETHOD.

  METHOD departmentset_update_entity.
    DATA ls_department TYPE zcl_employee_service=>ty_department.
    io_data_provider->read_entry_data( IMPORTING es_data = ls_department ).
    NEW zcl_employee_service( )->save_department( ls_department ).
  ENDMETHOD.

  METHOD departmentset_delete_entity.
    DATA(lv_department_id) = CONV zdepartment-department_id(
      it_key_tab[ name = 'DepartmentId' ]-value OPTIONAL ).
    NEW zcl_employee_service( )->delete_department( lv_department_id ).
  ENDMETHOD.
ENDCLASS.
