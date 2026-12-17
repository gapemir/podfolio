<?php
    require_once("../inc.php");

    header("Content-Type: application/json; charset=UTF-8");

    $data = JSON_decode(file_get_contents("php://input"), true);

    $userid = $data['userid'];
    $storeid = $data['storeid'];
    $token = $data['token'];

    if(validity($userid, $token) != Ret::Ok->value) {
        echo JSON_encode(["status" => Ret::UserTokenMissmatch->value]);
        exit();
    }
    $sql = "SELECT storeid, name FROM file WHERE storeid = ? AND userid = ?";
    $result = mysqli_execute_query($conn, $sql, [$storeid, $userid]);
    $row = mysqli_fetch_assoc($result);
    if( !$row ) {
        echo json_encode( [ "status" => Ret::FileNotExists->value ] );
        exit();
    }

    $sql = "DELETE FROM file WHERE storeid = ? AND userid = ?";
    if( mysqli_execute_query($conn, $sql, [$storeid, $userid]) ) {
        removeStoredFile($userid, $row['storeid'], $row['name']);
        echo json_encode( [ "status" => Ret::Ok->value ] );
    } else {
        echo json_encode( [ "status" => Ret::Other->value, "message" => "Failed to delete file record from database" ] );
    }
