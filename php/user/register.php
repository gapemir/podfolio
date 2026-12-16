<?php
    // ini_set('display_errors', 1);
    // ini_set('display_startup_errors', 1);
    // error_reporting(E_ALL);

    require_once("../inc.php");

    header("Content-Type: application/json; charset=UTF-8");

    $data = JSON_decode(file_get_contents("php://input"), true);
    $username = $data['username'];
    $password = $data['password'];
    $email = $data['email'];


    //$password = password_hash($password, PASSWORD_DEFAULT);
    $encUsername = hash("sha256", $username . time());
    $encUsername = substr($encUsername, 0, 16);
    $encUsername = strtoupper($encUsername);

    $sql = "SELECT * FROM user WHERE username = ? OR email = ?";
    $result = mysqli_execute_query($conn, $sql, [$username, $email]);
    if( mysqli_num_rows($result) > 0 ) {
        echo JSON_encode(["status" => Ret::UserExists->value]);
        exit();
    }


    if( !mkdir( "../../data/$encUsername") ){
        echo JSON_encode(["status" => Ret::Other->value, "message" => "cant create directory"]);
        exit();
    }

    $token = bin2hex(random_bytes(32));
    $sql = "INSERT INTO user (username, userid, password, email, token) VALUES (?, ?, ?, ?, ?)";
    if( mysqli_execute_query($conn, $sql, [$username, $encUsername, $password, $email, $token]) ) {
        echo JSON_encode(["status" => Ret::Ok->value, "token" => $token, "userid" => $encUsername]);
    } else {
        echo JSON_encode(["status" => Ret::Other->value, "message" => "could not insert into database, error=".mysqli_error($conn).""]);
    }
?>
